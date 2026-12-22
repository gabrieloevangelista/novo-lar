import { createEmptyJourney, generateProtocol, isStep1Complete, isStep2Complete, isStep3Complete, isStep4Complete, isStep5Complete, isStep6Complete } from "@/lib/journeyEngine";
import { slotsForDate } from "@/lib/agenda";
import { isPastIsoDate } from "@/lib/dates";
import type { ClientJourneyRecord } from "@/types/platform";
import { FIELDS, type FormField } from "@/lib/mcp/fields";
import { isSlotTaken, loadAgenda, loadJourney, saveJourney } from "@/lib/mcp/store";
import { setAccountJourney, type McpAccount } from "@/lib/mcp/accountDb";

export class ToolError extends Error {}

const describe = (f: FormField) => ({
  campo: f.nome,
  etapa: f.etapa,
  pergunta: f.pergunta,
  explicacao: f.explicacao,
  tipo: f.tipo,
  ...(f.opcoes ? { opcoes: f.opcoes } : {}),
});

const empty = (v: unknown) => v === null || v === undefined || v === "";

/** Dados sensíveis voltam mascarados para não ficarem repetidos na conversa. */
function shown(f: FormField, v: unknown) {
  if (f.nome === "cpf_cnpj") return `final ${String(v).replace(/\D/g, "").slice(-2)}`;
  return v;
}

function status(j: ClientJourneyRecord) {
  const missing = FIELDS.filter((f) => f.obrigatorio(j) && empty(f.valor(j)));
  return {
    preenchidos: Object.fromEntries(
      FIELDS.filter((f) => !empty(f.valor(j))).map((f) => [f.nome, shown(f, f.valor(j))])
    ),
    proximo_campo: missing[0] ? describe(missing[0]) : null,
    faltam: missing.map((f) => f.nome),
    protocolo: j.protocol,
    enviado: Boolean(j.submittedAt),
  };
}

/** Cada conta só enxerga a ficha que ela mesma começou por aqui. */
async function open(account: McpAccount) {
  const journey = account.journeyId ? await loadJourney(account.journeyId) : null;
  if (!journey) throw new ToolError("Ainda não há ficha nesta conta. Comece com iniciar_cadastro.");
  return journey;
}

const STEP_CHECKS = [isStep1Complete, isStep2Complete, isStep3Complete, isStep4Complete, isStep5Complete, isStep6Complete];

export const TOOLS = [
  {
    name: "listar_campos",
    description: "Lista todos os campos do formulário da Novo Lar, com a pergunta, a explicação e as opções de cada um.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "iniciar_cadastro",
    description:
      "Começa a ficha da conta, ou continua a que já está em andamento. Antes de chamar, avise que os dados serão salvos pela Novo Lar para atendimento e pergunte se a pessoa aceita (LGPD). Só envie aceita_lgpd=true se ela responder que sim.",
    inputSchema: { type: "object", properties: { aceita_lgpd: { type: "boolean" } }, required: ["aceita_lgpd"] },
  },
  {
    name: "preencher_campos",
    description:
      "Grava uma ou mais respostas. Faça uma pergunta por vez, explique o campo quando a pessoa tiver dúvida e nunca invente respostas.",
    inputSchema: {
      type: "object",
      properties: { respostas: { type: "object", description: "Objeto campo: valor.", additionalProperties: true } },
      required: ["respostas"],
    },
  },
  {
    name: "ver_situacao",
    description: "Mostra o que já foi preenchido, o que falta e o próximo campo a perguntar.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "horarios_disponiveis",
    description: "Horários livres para reunião em uma data (AAAA-MM-DD), no horário de Brasília.",
    inputSchema: { type: "object", properties: { data: { type: "string" } }, required: ["data"] },
  },
  {
    name: "agendar_reuniao",
    description: "Marca uma reunião online depois que a pessoa escolher data e horário.",
    inputSchema: {
      type: "object",
      properties: { data: { type: "string" }, horario: { type: "string" }, observacao: { type: "string" } },
      required: ["data", "horario"],
    },
  },
  {
    name: "enviar_jornada",
    description: "Envia a ficha para a equipe e gera o protocolo. Só chame depois de a pessoa revisar e confirmar.",
    inputSchema: {
      type: "object",
      properties: { confirmado: { type: "boolean" } },
      required: ["confirmado"],
    },
  },
];

async function freeSlots(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isPastIsoDate(date)) {
    throw new ToolError("Informe uma data de hoje em diante, no formato AAAA-MM-DD.");
  }
  const slots = slotsForDate(await loadAgenda(), date);
  const taken = await Promise.all(slots.map((s) => isSlotTaken(date, s)));
  return slots.filter((_, i) => !taken[i]);
}

export async function callTool(name: string, args: Record<string, unknown>, account: McpAccount) {
  switch (name) {
    case "listar_campos":
      return { campos: FIELDS.map(describe) };

    case "iniciar_cadastro": {
      if (args.aceita_lgpd !== true) {
        throw new ToolError("Sem o consentimento (LGPD) nada pode ser salvo.");
      }
      const current = account.journeyId ? await loadJourney(account.journeyId) : null;
      if (current && !current.submittedAt) return status(current);
      const journey = createEmptyJourney();
      journey.client.lgpdAccepted = true;
      journey.client.lgpdAcceptedAt = new Date().toISOString();
      journey.client.fullName = account.fullName;
      journey.client.email = account.email;
      journey.client.whatsapp = account.phone;
      journey.land.state = "";
      await saveJourney(journey);
      await setAccountJourney(account.userId, journey.id);
      account.journeyId = journey.id;
      return status(journey);
    }

    case "preencher_campos": {
      const journey = await open(account);
      if (journey.submittedAt) throw new ToolError("Esta ficha já foi enviada. Mudanças são feitas pelo site.");
      const answers = (args.respostas || {}) as Record<string, unknown>;
      const recusados: Record<string, string> = {};
      // Na ordem do formulário, para a modalidade ser gravada antes das perguntas dela
      for (const field of FIELDS) {
        if (!(field.nome in answers)) continue;
        const problem = field.gravar(journey, String(answers[field.nome] ?? ""));
        if (problem) recusados[field.nome] = problem;
      }
      for (const key of Object.keys(answers)) {
        if (!FIELDS.some((f) => f.nome === key)) recusados[key] = "Campo desconhecido. Use listar_campos.";
      }
      const firstOpen = STEP_CHECKS.findIndex((done) => !done(journey));
      journey.currentStep = firstOpen === -1 ? 7 : firstOpen + 1;
      await saveJourney(journey);
      return { recusados, ...status(journey) };
    }

    case "ver_situacao":
      return status(await open(account));

    case "horarios_disponiveis":
      return { data: args.data, horarios: await freeSlots(String(args.data || "")) };

    case "agendar_reuniao": {
      const journey = await open(account);
      const date = String(args.data || "");
      const time = String(args.horario || "");
      if (journey.appointments.some((a) => a.status !== "cancelado")) {
        throw new ToolError("Já existe uma reunião marcada. Para trocar, use o site.");
      }
      const free = await freeSlots(date);
      if (!free.includes(time)) throw new ToolError(`Horário indisponível. Livres: ${free.join(", ") || "nenhum"}.`);
      journey.appointments.push({
        id: `apt-${Date.now()}`,
        appointmentType: "reuniao_online",
        desiredDate: date,
        desiredTime: time,
        notes: String(args.observacao || "Agendado por conversa").slice(0, 300),
        status: "aguardando_confirmacao",
        createdAt: new Date().toISOString(),
      });
      await saveJourney(journey);
      return { agendado: { data: date, horario: time, situacao: "aguardando confirmação" } };
    }

    case "enviar_jornada": {
      const journey = await open(account);
      if (args.confirmado !== true) throw new ToolError("Peça a confirmação da pessoa antes de enviar.");
      if (journey.submittedAt) return { protocolo: journey.protocol, enviado: true };
      const { faltam } = status(journey);
      if (faltam.length) throw new ToolError(`Ainda faltam: ${faltam.join(", ")}.`);
      const now = new Date().toISOString();
      journey.protocol ??= generateProtocol();
      journey.submittedAt = now;
      journey.currentStep = 10;
      journey.technicalEvaluation.propertyEvalStatus =
        journey.land.ownershipStatus === "JA_POSSUI" ? "em_analise_tecnica" : "aguardando_terreno";
      journey.technicalEvaluation.updatedAt = now;
      await saveJourney(journey);
      return {
        protocolo: journey.protocol,
        enviado: true,
        proximo_passo: "Para enviar fotos e projetos, retome no site com o protocolo e o e-mail.",
      };
    }

    default:
      throw new ToolError("Ferramenta desconhecida.");
  }
}
