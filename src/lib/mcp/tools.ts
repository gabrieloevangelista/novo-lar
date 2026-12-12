import { randomInt } from "node:crypto";
import { z } from "zod";
import type { NeonQueryFunction } from "@neondatabase/serverless";
import { toUuid } from "@/lib/db";
import {
  findJourneyIdByProtocolDb,
  loadPlatformSnapshot,
  saveJourneyDb,
} from "@/lib/neonRepository";
import { computeJourneyProgress, createEmptyJourney } from "@/lib/journeyEngine";
import { findOpenJourneyForClient } from "@/lib/leads";
import type { ClientJourneyRecord, Development } from "@/types/platform";
import { auditMcpAction } from "@/lib/mcp/audit";

type SqlClient = NeonQueryFunction<false, false>;

export interface McpToolContext {
  sql: SqlClient;
  /** Identificador curto do token que chamou (hash), usado só na auditoria. */
  callerId: string;
}

export interface McpToolResult {
  text: string;
  isError?: boolean;
}

/** Erro previsível de uso da ferramenta: vira resposta com isError, sem expor detalhes internos. */
export class McpToolError extends Error {}

const protocolSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^LAR-\d{8}-[A-Z0-9]{4}$/, "Protocolo no formato LAR-AAAAMMDD-XXXX.");

const nameSchema = z.string().trim().min(3, "Nome muito curto.").max(120);
const emailSchema = z.string().trim().toLowerCase().email("E-mail inválido.").max(160);
const whatsappSchema = z
  .string()
  .trim()
  .max(30)
  .refine((v) => {
    const digits = v.replace(/\D/g, "");
    return digits.length >= 10 && digits.length <= 13;
  }, "WhatsApp com DDD, de 10 a 13 dígitos.");
const purposeSchema = z.enum(["morar", "investir"]);

const listarInput = z
  .object({
    cidade: z.string().trim().max(80).optional(),
    construtora: z.string().trim().max(80).optional(),
    busca: z.string().trim().max(80).optional(),
    limite: z.number().int().min(1).max(100).optional(),
  })
  .strict();

const consultarInput = z.object({ protocolo: protocolSchema }).strict();

const criarInput = z
  .object({
    nome: nameSchema,
    email: emailSchema,
    whatsapp: whatsappSchema,
    finalidade: purposeSchema.optional(),
    consentimentoLgpd: z.literal(true, {
      errorMap: () => ({
        message: "A ficha só é criada com o consentimento do titular para o tratamento dos dados (LGPD).",
      }),
    }),
  })
  .strict();

const atualizarInput = z
  .object({
    protocolo: protocolSchema,
    nome: nameSchema.optional(),
    email: emailSchema.optional(),
    whatsapp: whatsappSchema.optional(),
    finalidade: purposeSchema.optional(),
  })
  .strict()
  .refine(
    (v) => v.nome !== undefined || v.email !== undefined || v.whatsapp !== undefined || v.finalidade !== undefined,
    "Informe ao menos um campo para atualizar."
  );

function normalize(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

/** Mostra só os 2 últimos dígitos do CPF/CNPJ (minimização de dados). */
function maskDocument(doc?: string): string | null {
  const digits = (doc || "").replace(/\D/g, "");
  if (!digits) return null;
  return `${"*".repeat(Math.max(0, digits.length - 2))}${digits.slice(-2)}`;
}

function generateSecureProtocol(): string {
  const now = new Date();
  const date = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 4; i++) suffix += alphabet[randomInt(alphabet.length)];
  return `LAR-${date}-${suffix}`;
}

function publicDevelopment(d: Development) {
  return {
    slug: d.slug,
    nome: d.name,
    cidade: d.city,
    estado: d.state,
    construtora: d.developerName,
    padrao: d.landStandard ?? null,
    statusComercial: d.commercialStatus,
    metragemMinimaM2: d.minLotAreaM2,
    metragemMaximaM2: d.maxLotAreaM2,
    siteOficial: d.website ?? null,
    pagina: `/terrenos/${d.slug}`,
  };
}

function fichaSummary(j: ClientJourneyRecord) {
  const progress = computeJourneyProgress(j);
  return {
    protocolo: j.protocol,
    etapaAtual: progress.currentStep,
    percentualConcluido: progress.percentComplete,
    proximaAtividade: progress.nextActivity,
    criadaEm: j.createdAt,
    atualizadaEm: j.updatedAt,
    enviadaEm: j.submittedAt,
    cliente: {
      nome: j.client.fullName,
      email: j.client.email,
      whatsapp: j.client.whatsapp,
      finalidade: j.client.constructionPurpose || null,
      documento: maskDocument(j.client.document),
      consentimentoLgpd: j.client.lgpdAccepted,
    },
  };
}

async function loadJourneyByProtocol(sql: SqlClient, protocolo: string): Promise<ClientJourneyRecord> {
  const id = await findJourneyIdByProtocolDb(sql, protocolo);
  if (!id) throw new McpToolError("Nenhuma ficha com esse protocolo.");
  const snapshot = await loadPlatformSnapshot(sql);
  const journey = snapshot.journeys.find((j) => toUuid(j.id) === toUuid(id));
  if (!journey) throw new McpToolError("Nenhuma ficha com esse protocolo.");
  return journey;
}

function parse<T>(schema: z.ZodType<T>, args: unknown): T {
  const result = schema.safeParse(args ?? {});
  if (!result.success) {
    const message = result.error.issues.map((i) => i.message).join(" ");
    throw new McpToolError(message || "Parâmetros inválidos.");
  }
  return result.data;
}

function json(value: unknown): McpToolResult {
  return { text: JSON.stringify(value, null, 2) };
}

interface ToolDefinition {
  name: string;
  title: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: { readOnlyHint: boolean; destructiveHint: boolean; idempotentHint: boolean };
  handler: (args: unknown, ctx: McpToolContext) => Promise<McpToolResult>;
}

export const MCP_TOOLS: ToolDefinition[] = [
  {
    name: "listar_empreendimentos",
    title: "Listar empreendimentos",
    description:
      "Lista os loteamentos ativos do Novo Lar, com cidade, construtora, padrão e metragem. Só dados públicos do catálogo.",
    inputSchema: {
      type: "object",
      properties: {
        cidade: { type: "string", description: "Filtra pela cidade (ex.: Itu)." },
        construtora: { type: "string", description: "Filtra pela construtora (ex.: Alphaville)." },
        busca: { type: "string", description: "Trecho do nome do loteamento." },
        limite: { type: "integer", minimum: 1, maximum: 100, description: "Padrão 30." },
      },
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    async handler(args, { sql }) {
      const input = parse(listarInput, args);
      const snapshot = await loadPlatformSnapshot(sql);
      const city = input.cidade ? normalize(input.cidade) : null;
      const developer = input.construtora ? normalize(input.construtora) : null;
      const search = input.busca ? normalize(input.busca) : null;
      const matches = snapshot.developments.filter(
        (d) =>
          d.isActive &&
          (!city || normalize(d.city).includes(city)) &&
          (!developer || normalize(d.developerName).includes(developer)) &&
          (!search || normalize(d.name).includes(search))
      );
      const limit = input.limite ?? 30;
      return json({
        total: matches.length,
        mostrando: Math.min(limit, matches.length),
        empreendimentos: matches.slice(0, limit).map(publicDevelopment),
      });
    },
  },
  {
    name: "consultar_ficha",
    title: "Consultar ficha por protocolo",
    description:
      "Mostra o resumo de uma ficha de cliente pelo protocolo (LAR-AAAAMMDD-XXXX): etapa, progresso e contato. O documento vem mascarado. Cada consulta fica registrada na auditoria da ficha.",
    inputSchema: {
      type: "object",
      properties: { protocolo: { type: "string", description: "Ex.: LAR-20261212-AB12" } },
      required: ["protocolo"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true },
    async handler(args, { sql, callerId }) {
      const { protocolo } = parse(consultarInput, args);
      const journey = await loadJourneyByProtocol(sql, protocolo);
      await auditMcpAction(sql, journey.id, "Ficha consultada via MCP", `Chamador ${callerId}.`);
      return json(fichaSummary(journey));
    },
  },
  {
    name: "criar_ficha",
    title: "Criar ficha",
    description:
      "Cria a ficha de um novo cliente na Etapa 01 e devolve o protocolo. Exige o consentimento do titular (LGPD). Se já houver uma ficha aberta com o mesmo e-mail ou WhatsApp, devolve o protocolo dela em vez de duplicar.",
    inputSchema: {
      type: "object",
      properties: {
        nome: { type: "string", description: "Nome completo do cliente." },
        email: { type: "string", description: "E-mail do cliente." },
        whatsapp: { type: "string", description: "WhatsApp com DDD." },
        finalidade: { type: "string", enum: ["morar", "investir"] },
        consentimentoLgpd: {
          type: "boolean",
          const: true,
          description: "true só quando o próprio cliente autorizou o uso dos dados.",
        },
      },
      required: ["nome", "email", "whatsapp", "consentimentoLgpd"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
    async handler(args, { sql, callerId }) {
      const input = parse(criarInput, args);
      const snapshot = await loadPlatformSnapshot(sql);
      const identity = { email: input.email, whatsapp: input.whatsapp, document: "" };
      const existing = findOpenJourneyForClient(snapshot.journeys, identity);
      if (existing) {
        await auditMcpAction(sql, existing.id, "Ficha existente devolvida via MCP", `Chamador ${callerId}.`);
        return json({ criada: false, motivo: "Já existe uma ficha aberta para este contato.", protocolo: existing.protocol });
      }

      const now = new Date().toISOString();
      const journey = createEmptyJourney();
      journey.protocol = generateSecureProtocol();
      journey.client = {
        ...journey.client,
        fullName: input.nome,
        email: input.email,
        whatsapp: input.whatsapp,
        constructionPurpose: input.finalidade ?? "",
        lgpdAccepted: true,
        lgpdAcceptedAt: now,
      };
      await saveJourneyDb(sql, journey);
      await auditMcpAction(sql, journey.id, "Ficha criada via MCP", `Chamador ${callerId}.`);
      return json({ criada: true, protocolo: journey.protocol });
    },
  },
  {
    name: "atualizar_ficha",
    title: "Atualizar ficha",
    description:
      "Atualiza nome, e-mail, WhatsApp ou finalidade de uma ficha existente, pelo protocolo. Os outros dados da ficha ficam como estão. Cada alteração fica registrada na auditoria.",
    inputSchema: {
      type: "object",
      properties: {
        protocolo: { type: "string", description: "Ex.: LAR-20261212-AB12" },
        nome: { type: "string" },
        email: { type: "string" },
        whatsapp: { type: "string" },
        finalidade: { type: "string", enum: ["morar", "investir"] },
      },
      required: ["protocolo"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
    async handler(args, { sql, callerId }) {
      const input = parse(atualizarInput, args);
      const journey = await loadJourneyByProtocol(sql, input.protocolo);
      const changed: string[] = [];
      const client = { ...journey.client };
      if (input.nome !== undefined && input.nome !== client.fullName) {
        client.fullName = input.nome;
        changed.push("nome");
      }
      if (input.email !== undefined && input.email !== client.email) {
        client.email = input.email;
        changed.push("e-mail");
      }
      if (input.whatsapp !== undefined && input.whatsapp !== client.whatsapp) {
        client.whatsapp = input.whatsapp;
        changed.push("WhatsApp");
      }
      if (input.finalidade !== undefined && input.finalidade !== client.constructionPurpose) {
        client.constructionPurpose = input.finalidade;
        changed.push("finalidade");
      }
      if (changed.length === 0) {
        return json({ atualizada: false, motivo: "Os valores informados já são os da ficha.", ficha: fichaSummary(journey) });
      }
      const updated: ClientJourneyRecord = { ...journey, client, updatedAt: new Date().toISOString() };
      await saveJourneyDb(sql, updated);
      await auditMcpAction(
        sql,
        journey.id,
        "Ficha atualizada via MCP",
        `Campos: ${changed.join(", ")}. Chamador ${callerId}.`
      );
      return json({ atualizada: true, campos: changed, ficha: fichaSummary(updated) });
    },
  },
];

export function findMcpTool(name: unknown): ToolDefinition | undefined {
  return typeof name === "string" ? MCP_TOOLS.find((t) => t.name === name) : undefined;
}
