import { createHash } from "crypto";
import { getSql } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/clientAuth";
import { safeEqualText } from "@/lib/signedCookies";

export const ADMIN_MIN_PASSWORD = 10;

/** Hash do código de primeiro acesso. Só vale enquanto não existe nenhum administrador. */
const SETUP_CODE_HASH = "5cae12b461b7e0c5965b9be257d5561a1ea2852fc9fec049e383ded20a52d83f";

export function isSetupCode(code: string): boolean {
  return safeEqualText(createHash("sha256").update(code.trim().toUpperCase()).digest("hex"), SETUP_CODE_HASH);
}

/** Sem banco (desenvolvimento), as contas ficam na memória. */
const memory: Map<string, string> = ((globalThis as Record<string, unknown>).__admins ??= new Map()) as Map<
  string,
  string
>;

let ready = false;

async function ensureSchema() {
  const sql = getSql();
  if (!sql || ready) return;
  await sql`
    create table if not exists public.admin_panel_access (
      email text primary key,
      password_hash text not null,
      updated_at timestamptz not null default now()
    )
  `;
  ready = true;
}

export async function countAdmins(): Promise<number> {
  const sql = getSql();
  if (!sql) return memory.size;
  await ensureSchema();
  const rows = await sql`select count(*)::int as total from public.admin_panel_access`;
  return Number(rows[0]?.total ?? 0);
}

export async function checkAdminPassword(email: string, password: string): Promise<boolean> {
  const sql = getSql();
  let stored = memory.get(email);
  if (sql) {
    await ensureSchema();
    const rows = await sql`select password_hash from public.admin_panel_access where email = ${email} limit 1`;
    stored = rows[0] ? String(rows[0].password_hash) : undefined;
  }
  return Boolean(stored && verifyPassword(password, stored));
}

/** Cria o administrador ou troca a senha de um que já existe. */
export async function saveAdmin(email: string, password: string): Promise<void> {
  const hash = hashPassword(password);
  const sql = getSql();
  if (!sql) {
    memory.set(email, hash);
    return;
  }
  await ensureSchema();
  await sql`
    insert into public.admin_panel_access (email, password_hash, updated_at)
    values (${email}, ${hash}, now())
    on conflict (email) do update set password_hash = excluded.password_hash, updated_at = now()
  `;
}

export function validateAdminInput(email: string, password: string): string | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Informe um e-mail válido.";
  if (password.length < ADMIN_MIN_PASSWORD) return `A senha precisa de ${ADMIN_MIN_PASSWORD} caracteres ou mais.`;
  return null;
}
