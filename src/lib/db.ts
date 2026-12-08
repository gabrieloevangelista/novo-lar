import { createHash } from "crypto";
import { neon } from "@neondatabase/serverless";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  if (!url || !url.startsWith("postgres")) return false;
  if (url.includes("SUA_SENHA") || url.includes("ep-seu-endpoint")) return false;
  return true;
}

export function getSql() {
  if (!isDatabaseConfigured()) {
    return null;
  }
  return neon(process.env.DATABASE_URL!.trim());
}

/**
 * Converte qualquer identificador de texto (ex: "reg-itu", "dev-senses-atibaia", "journey-123")
 * em um UUID válido e determinístico compatível com colunas UUID do PostgreSQL/Neon.
 * Se já for um UUID válido, retorna o próprio valor em minúsculas.
 */
export function toUuid(id: string): string {
  const trimmed = id.trim();
  if (UUID_REGEX.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  const hash = createHash("md5").update(`novo-lar:${trimmed}`).digest("hex");
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-a${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
}
