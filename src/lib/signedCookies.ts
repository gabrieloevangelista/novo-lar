import { createHash, createHmac, timingSafeEqual } from "crypto";

/**
 * Chave de assinatura derivada de um segredo que só existe no servidor.
 * Usa APP_SESSION_SECRET quando configurado e, na falta dele, a própria DATABASE_URL
 * (que nunca sai do servidor). Sem nenhum dos dois, assinaturas ficam desativadas.
 */
function getSigningKey(purpose: string): Buffer | null {
  const secret =
    process.env.APP_SESSION_SECRET?.trim() ||
    process.env.ADMIN_SESSION_SECRET?.trim() ||
    process.env.DATABASE_URL?.trim();
  if (!secret) return null;
  return createHash("sha256").update(`novolar:${purpose}:${secret}`).digest();
}

export function signPayload(purpose: string, payload: unknown): string | null {
  const key = getSigningKey(purpose);
  if (!key) return null;
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = createHmac("sha256", key).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyPayload<T>(purpose: string, token: string | undefined | null): T | null {
  if (!token) return null;
  const key = getSigningKey(purpose);
  if (!key) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = createHmac("sha256", key).update(body).digest();
  let given: Buffer;
  try {
    given = Buffer.from(sig, "base64url");
  } catch {
    return null;
  }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export function safeEqualText(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}
