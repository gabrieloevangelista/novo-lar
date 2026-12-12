import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { isMcpConfigured, isMcpRequestAuthorized, mcpCallerId } from "@/lib/mcp/auth";
import { MCP_TOOLS, McpToolError, findMcpTool } from "@/lib/mcp/tools";

/**
 * Servidor MCP (Streamable HTTP, sem sessão) para a equipe usar o Novo Lar a partir do Claude.
 * Exige "Authorization: Bearer <MCP_ACCESS_TOKEN>". Sem a variável no ambiente, fica desativado.
 * Respostas sempre em JSON; nada é transmitido por SSE.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PROTOCOL_VERSION = "2025-06-18";
const SUPPORTED_VERSIONS = new Set(["2025-06-18", "2025-03-26", "2024-11-05"]);
const MAX_BODY_BYTES = 64 * 1024;
const NO_STORE = { "Cache-Control": "no-store" };

type JsonRpcId = string | number | null;
interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: JsonRpcId;
  method: string;
  params?: Record<string, unknown>;
}

function rpcResult(id: JsonRpcId, result: unknown) {
  return { jsonrpc: "2.0" as const, id, result };
}

function rpcError(id: JsonRpcId, code: number, message: string) {
  return { jsonrpc: "2.0" as const, id, error: { code, message } };
}

function httpError(status: number, message: string, headers: Record<string, string> = {}) {
  return NextResponse.json(rpcError(null, -32000, message), {
    status,
    headers: { ...NO_STORE, ...headers },
  });
}

async function handleMessage(
  msg: JsonRpcRequest,
  ctx: { callerId: string }
): Promise<object | null> {
  const id = msg.id ?? null;
  const isNotification = msg.id === undefined;

  switch (msg.method) {
    case "initialize": {
      const requested = typeof msg.params?.protocolVersion === "string" ? msg.params.protocolVersion : "";
      return rpcResult(id, {
        protocolVersion: SUPPORTED_VERSIONS.has(requested) ? requested : PROTOCOL_VERSION,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "novo-lar", title: "Novo Lar", version: "1.0.0" },
        instructions:
          "Ferramentas internas da equipe Novo Lar. Fichas têm dados pessoais protegidos pela LGPD: consulte só o necessário e nunca crie ficha sem o consentimento do titular.",
      });
    }
    case "notifications/initialized":
    case "notifications/cancelled":
      return null;
    case "ping":
      return rpcResult(id, {});
    case "tools/list":
      return rpcResult(id, {
        tools: MCP_TOOLS.map(({ name, title, description, inputSchema, annotations }) => ({
          name,
          title,
          description,
          inputSchema,
          annotations,
        })),
      });
    case "tools/call": {
      const tool = findMcpTool(msg.params?.name);
      if (!tool) return rpcError(id, -32602, "Ferramenta desconhecida.");
      const sql = getSql();
      if (!sql) return rpcError(id, -32603, "Banco de dados indisponível.");
      try {
        const result = await tool.handler(msg.params?.arguments, { sql, callerId: ctx.callerId });
        return rpcResult(id, {
          content: [{ type: "text", text: result.text }],
          isError: Boolean(result.isError),
        });
      } catch (err) {
        if (err instanceof McpToolError) {
          return rpcResult(id, { content: [{ type: "text", text: err.message }], isError: true });
        }
        // Só o tipo do erro vai para o log: nunca argumentos, que podem ter dados pessoais.
        console.error("[mcp] falha na ferramenta", tool.name, err instanceof Error ? err.name : "erro");
        return rpcError(id, -32603, "Erro interno ao executar a ferramenta.");
      }
    }
    default:
      return isNotification ? null : rpcError(id, -32601, "Método não suportado.");
  }
}

export async function POST(request: NextRequest) {
  if (!isMcpConfigured()) {
    return httpError(503, "Servidor MCP desativado.");
  }

  // Limite por IP antes da autenticação, contra tentativas de adivinhar o token.
  const ipLimit = checkRateLimit(`mcp-ip:${getClientIp(request)}`, {
    maxAttempts: 60,
    windowMs: 60_000,
    blockDurationMs: 10 * 60_000,
  });
  if (!ipLimit.allowed) {
    return httpError(429, "Muitas requisições.", { "Retry-After": String(ipLimit.retryAfterSeconds) });
  }

  if (!isMcpRequestAuthorized(request)) {
    return httpError(401, "Não autorizado.", { "WWW-Authenticate": 'Bearer realm="novo-lar-mcp"' });
  }

  const callerId = mcpCallerId(request);
  const callerLimit = checkRateLimit(`mcp-token:${callerId}`, {
    maxAttempts: 30,
    windowMs: 60_000,
    blockDurationMs: 2 * 60_000,
  });
  if (!callerLimit.allowed) {
    return httpError(429, "Muitas requisições.", { "Retry-After": String(callerLimit.retryAfterSeconds) });
  }

  const raw = await request.text();
  if (Buffer.byteLength(raw, "utf8") > MAX_BODY_BYTES) {
    return httpError(413, "Conteúdo muito grande.");
  }

  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json(rpcError(null, -32700, "JSON inválido."), { status: 400, headers: NO_STORE });
  }

  const batch = Array.isArray(payload);
  const messages = (batch ? payload : [payload]) as unknown[];
  if (messages.length === 0 || messages.length > 10) {
    return NextResponse.json(rpcError(null, -32600, "Requisição inválida."), { status: 400, headers: NO_STORE });
  }

  const responses: object[] = [];
  for (const m of messages) {
    const msg = m as Partial<JsonRpcRequest>;
    if (!msg || msg.jsonrpc !== "2.0" || typeof msg.method !== "string") {
      responses.push(rpcError((msg?.id as JsonRpcId) ?? null, -32600, "Requisição inválida."));
      continue;
    }
    const response = await handleMessage(msg as JsonRpcRequest, { callerId });
    if (response) responses.push(response);
  }

  if (responses.length === 0) {
    return new NextResponse(null, { status: 202, headers: NO_STORE });
  }
  return NextResponse.json(batch ? responses : responses[0], {
    headers: { ...NO_STORE, "MCP-Protocol-Version": PROTOCOL_VERSION },
  });
}

/** Sem sessão nem stream do servidor para o cliente. */
export function GET() {
  return new NextResponse(null, { status: 405, headers: { Allow: "POST", ...NO_STORE } });
}

export function DELETE() {
  return new NextResponse(null, { status: 405, headers: { Allow: "POST", ...NO_STORE } });
}
