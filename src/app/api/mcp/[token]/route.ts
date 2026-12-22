import { NextRequest, NextResponse } from "next/server";
import { callTool, ToolError, TOOLS } from "@/lib/mcp/tools";
import { isMcpStoreAvailable } from "@/lib/mcp/store";
import { checkRateLimit } from "@/lib/security";
import { findAccountByToken } from "@/lib/mcp/accountDb";

export const dynamic = "force-dynamic";

/**
 * Servidor MCP (Streamable HTTP, sem sessão) para preencher a jornada conversando
 * com o Claude ou o ChatGPT. Cada conta tem um endereço próprio, gerado em /conta/conectar.
 */
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

const INSTRUCTIONS =
  "Você ajuda a pessoa a preencher a jornada da Novo Lar para construir a casa. Fale em português. " +
  "Primeiro peça o consentimento LGPD e chame iniciar_cadastro. Depois siga o proximo_campo, uma pergunta por vez, " +
  "explique o campo quando houver dúvida e salve com preencher_campos. Nunca invente dados. No fim, revise com a pessoa antes de enviar_jornada.";

type Message = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };

const reply = (id: Message["id"], body: object) => NextResponse.json({ jsonrpc: "2.0", id, ...body });

export async function POST(request: NextRequest, context: { params: Promise<{ token: string }> }) {
  const { token } = await context.params;
  const account = await findAccountByToken(token);
  if (!account) {
    return NextResponse.json({ error: "Link inválido. Gere um novo na sua conta." }, { status: 401 });
  }
  if (!checkRateLimit(`mcp:${account.userId}`, { maxAttempts: 120, windowMs: 60_000, blockDurationMs: 60_000 }).allowed) {
    return NextResponse.json({ error: "Muitas requisições." }, { status: 429 });
  }
  if (Number(request.headers.get("content-length") || 0) > 100_000) {
    return NextResponse.json({ error: "Conteúdo muito grande." }, { status: 413 });
  }

  let message: Message;
  try {
    message = (await request.json()) as Message;
  } catch {
    return reply(null, { error: { code: -32700, message: "JSON inválido." } });
  }
  const { id, method, params = {} } = message ?? {};
  if (typeof method !== "string") return reply(id ?? null, { error: { code: -32600, message: "Pedido inválido." } });
  if (id === undefined) return new NextResponse(null, { status: 202 });

  switch (method) {
    case "initialize": {
      const asked = String(params.protocolVersion || "");
      return reply(id, {
        result: {
          protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[1],
          capabilities: { tools: {} },
          serverInfo: {
            name: "novo-lar",
            title: "Novo Lar",
            version: "1.0.0",
            websiteUrl: request.nextUrl.origin,
            icons: [
              { src: `${request.nextUrl.origin}/favicon.svg`, mimeType: "image/svg+xml", sizes: ["any"] },
              { src: `${request.nextUrl.origin}/apple-touch-icon.png`, mimeType: "image/png", sizes: ["180x180"] },
            ],
          },
          instructions: INSTRUCTIONS,
        },
      });
    }
    case "ping":
      return reply(id, { result: {} });
    case "tools/list":
      return reply(id, { result: { tools: TOOLS } });
    case "tools/call": {
      const text = (value: string, isError = false) =>
        reply(id, { result: { content: [{ type: "text", text: value }], isError } });
      if (!isMcpStoreAvailable()) return text("O cadastro por conversa está indisponível no momento.", true);
      try {
        const args = (params.arguments || {}) as Record<string, unknown>;
        return text(JSON.stringify(await callTool(String(params.name || ""), args, account)));
      } catch (error) {
        if (error instanceof ToolError) return text(error.message, true);
        console.error("[mcp]", error instanceof Error ? error.message : "erro");
        return text("Não foi possível concluir agora. Tente novamente.", true);
      }
    }
    default:
      return reply(id, { error: { code: -32601, message: "Método não suportado." } });
  }
}

/** Sem fluxo de eventos do servidor para o cliente. */
export async function GET() {
  return new NextResponse(null, { status: 405, headers: { Allow: "POST" } });
}
