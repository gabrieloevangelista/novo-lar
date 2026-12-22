import { createHash, randomBytes } from "crypto";
import { getSql } from "@/lib/db";

/** Um link de conexão por conta. Só o hash do token fica guardado. */
interface Access {
  userId: string;
  tokenHash: string;
  journeyId: string | null;
}

const memory: Map<string, Access> = ((globalThis as Record<string, unknown>).__mcpAccess ??=
  new Map()) as Map<string, Access>;

let ready = false;

async function ensureSchema() {
  const sql = getSql();
  if (!sql || ready) return;
  await sql`
    create table if not exists public.client_mcp_access (
      user_id uuid primary key references public.client_users(id) on delete cascade,
      token_hash text not null unique,
      journey_id text,
      created_at timestamptz not null default now()
    )
  `;
  ready = true;
}

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Gera um link novo (o anterior deixa de funcionar). */
export async function createAccessToken(userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const sql = getSql();
  if (!sql) {
    memory.set(userId, { userId, tokenHash: hash(token), journeyId: memory.get(userId)?.journeyId ?? null });
    return token;
  }
  await ensureSchema();
  await sql`
    insert into public.client_mcp_access (user_id, token_hash)
    values (${userId}::uuid, ${hash(token)})
    on conflict (user_id) do update set token_hash = excluded.token_hash, created_at = now()
  `;
  return token;
}

export async function hasAccessToken(userId: string): Promise<boolean> {
  const sql = getSql();
  if (!sql) return memory.has(userId);
  await ensureSchema();
  const rows = await sql`select 1 from public.client_mcp_access where user_id = ${userId}::uuid`;
  return rows.length > 0;
}

export interface McpAccount {
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  journeyId: string | null;
}

export async function findAccountByToken(token: string): Promise<McpAccount | null> {
  if (!/^[\w-]{40,60}$/.test(token)) return null;
  const sql = getSql();
  if (!sql) {
    const found = [...memory.values()].find((a) => a.tokenHash === hash(token));
    return found
      ? { userId: found.userId, fullName: "", email: "", phone: "", journeyId: found.journeyId }
      : null;
  }
  await ensureSchema();
  const rows = await sql`
    select u.id, u.full_name, u.email, u.phone, a.journey_id
    from public.client_mcp_access a
    join public.client_users u on u.id = a.user_id
    where a.token_hash = ${hash(token)}
    limit 1
  `;
  const r = rows[0];
  return r
    ? {
        userId: String(r.id),
        fullName: String(r.full_name ?? ""),
        email: String(r.email ?? ""),
        phone: String(r.phone ?? ""),
        journeyId: r.journey_id ? String(r.journey_id) : null,
      }
    : null;
}

export async function setAccountJourney(userId: string, journeyId: string): Promise<void> {
  const sql = getSql();
  if (!sql) {
    const current = memory.get(userId);
    if (current) current.journeyId = journeyId;
    return;
  }
  await sql`update public.client_mcp_access set journey_id = ${journeyId} where user_id = ${userId}::uuid`;
}
