import { createHash, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

/**
 * O servidor MCP só funciona com MCP_ACCESS_TOKEN definido no ambiente (mínimo de 32 caracteres).
 * Sem a variável, a rota responde como desativada e nenhuma ferramenta roda.
 */
const MIN_TOKEN_LENGTH = 32;

function configuredToken(): string | null {
  const token = process.env.MCP_ACCESS_TOKEN?.trim();
  if (!token || token.length < MIN_TOKEN_LENGTH) return null;
  return token;
}

export function isMcpConfigured(): boolean {
  return configuredToken() !== null;
}

function digest(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

/** Confere o "Authorization: Bearer <token>" em tempo constante. */
export function isMcpRequestAuthorized(req: NextRequest): boolean {
  const expected = configuredToken();
  if (!expected) return false;
  const header = req.headers.get("authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (!match) return false;
  return timingSafeEqual(digest(match[1].trim()), digest(expected));
}

/** Identificador curto e não reversível do token, para limitar requisições e auditar sem expor o segredo. */
export function mcpCallerId(req: NextRequest): string {
  const header = req.headers.get("authorization") || "";
  return digest(header).toString("hex").slice(0, 12);
}
