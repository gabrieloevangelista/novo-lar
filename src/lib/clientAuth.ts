import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "crypto";
import type { NextResponse } from "next/server";
import { getSql } from "@/lib/db";

export const SESSION_COOKIE_NAME = "novolar_client_session";
const SESSION_DURATION_MS = 14 * 24 * 60 * 60 * 1000; // 14 dias

export interface PublicClientUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  createdAt: string;
}

interface StoredClientUser extends PublicClientUser {
  passwordHash: string;
  lgpdAcceptedAt: string;
}

interface StoredSession {
  tokenHash: string;
  userId: string;
  expiresAt: number;
}

interface StoredPasswordReset {
  tokenHash: string;
  userId: string;
  expiresAt: number;
  usedAt: number | null;
}

const RESET_DURATION_MS = 30 * 60 * 1000; // 30 minutos

// Fallback isolado em memória para desenvolvimento local quando DATABASE_URL ainda é placeholder
const globalForAuth = globalThis as unknown as {
  __novolarUsers?: Map<string, StoredClientUser>;
  __novolarSessions?: Map<string, StoredSession>;
  __novolarPasswordResets?: Map<string, StoredPasswordReset>;
  __novolarAuthSchemaReady?: boolean;
};

function getLocalPasswordResets(): Map<string, StoredPasswordReset> {
  if (!globalForAuth.__novolarPasswordResets) {
    globalForAuth.__novolarPasswordResets = new Map();
  }
  return globalForAuth.__novolarPasswordResets;
}

function getLocalUsers(): Map<string, StoredClientUser> {
  if (!globalForAuth.__novolarUsers) {
    globalForAuth.__novolarUsers = new Map();
  }
  return globalForAuth.__novolarUsers;
}

function getLocalSessions(): Map<string, StoredSession> {
  if (!globalForAuth.__novolarSessions) {
    globalForAuth.__novolarSessions = new Map();
  }
  return globalForAuth.__novolarSessions;
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, originalHex] = parts;
  try {
    const derived = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
    const original = Buffer.from(originalHex, "hex");
    if (derived.length !== original.length) return false;
    return timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

function hashSessionToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

async function ensureAuthSchema() {
  const sql = getSql();
  if (!sql || globalForAuth.__novolarAuthSchemaReady) return;
  await sql`
    create table if not exists public.client_users (
      id uuid primary key default gen_random_uuid(),
      full_name text not null,
      email text not null unique,
      phone text not null default '',
      password_hash text not null,
      lgpd_accepted_at timestamptz not null default now(),
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )
  `;
  await sql`
    create table if not exists public.client_sessions (
      token_hash text primary key,
      user_id uuid not null references public.client_users(id) on delete cascade,
      expires_at timestamptz not null,
      created_at timestamptz not null default now()
    )
  `;
  await sql`
    create table if not exists public.client_password_resets (
      token_hash text primary key,
      user_id uuid not null references public.client_users(id) on delete cascade,
      expires_at timestamptz not null,
      used_at timestamptz,
      created_at timestamptz not null default now()
    )
  `;
  globalForAuth.__novolarAuthSchemaReady = true;
}

export function attachSessionCookie(res: NextResponse, rawToken: string) {
  res.cookies.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_DURATION_MS / 1000),
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function createClientAccount(input: {
  fullName: string;
  email: string;
  phone?: string;
  password: string;
}): Promise<{ ok: true; user: PublicClientUser; sessionToken: string } | { ok: false; error: string }> {
  const email = normalizeEmail(input.email);
  const fullName = input.fullName.trim();
  const phone = (input.phone || "").trim();
  const passwordHash = hashPassword(input.password);
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAtIso = new Date(Date.now() + SESSION_DURATION_MS).toISOString();

  const sql = getSql();
  if (sql) {
    await ensureAuthSchema();
    const existing = await sql`
      select id from public.client_users where email = ${email} limit 1
    `;
    if (existing.length > 0) {
      return { ok: false, error: "Já existe uma conta cadastrada com este e-mail." };
    }

    const inserted = await sql`
      insert into public.client_users (full_name, email, phone, password_hash, lgpd_accepted_at)
      values (${fullName}, ${email}, ${phone}, ${passwordHash}, now())
      returning id, full_name, email, phone, created_at
    `;
    const row = inserted[0] as {
      id: string;
      full_name: string;
      email: string;
      phone: string;
      created_at: string;
    };

    await sql`
      insert into public.client_sessions (token_hash, user_id, expires_at)
      values (${tokenHash}, ${row.id}::uuid, ${expiresAtIso}::timestamptz)
    `;
    // Último acesso: é o que conta no prazo de guarda da conta
    await sql`update public.client_users set updated_at = now() where id = ${row.id}::uuid`;

    return {
      ok: true,
      user: {
        id: row.id,
        fullName: row.full_name,
        email: row.email,
        phone: row.phone,
        createdAt: String(row.created_at),
      },
      sessionToken: rawToken,
    };
  }

  // Fallback local quando DATABASE_URL ainda não foi configurada
  const users = getLocalUsers();
  for (const existing of users.values()) {
    if (existing.email === email) {
      return { ok: false, error: "Já existe uma conta cadastrada com este e-mail." };
    }
  }
  const now = new Date().toISOString();
  const newUser: StoredClientUser = {
    id: randomUUID(),
    fullName,
    email,
    phone,
    passwordHash,
    lgpdAcceptedAt: now,
    createdAt: now,
  };
  users.set(newUser.id, newUser);
  getLocalSessions().set(tokenHash, {
    tokenHash,
    userId: newUser.id,
    expiresAt: Date.now() + SESSION_DURATION_MS,
  });

  return {
    ok: true,
    user: {
      id: newUser.id,
      fullName: newUser.fullName,
      email: newUser.email,
      phone: newUser.phone,
      createdAt: newUser.createdAt,
    },
    sessionToken: rawToken,
  };
}

export async function authenticateClient(input: {
  email: string;
  password: string;
}): Promise<{ ok: true; user: PublicClientUser; sessionToken: string } | { ok: false; error: string }> {
  const email = normalizeEmail(input.email);
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAtIso = new Date(Date.now() + SESSION_DURATION_MS).toISOString();

  const sql = getSql();
  if (sql) {
    await ensureAuthSchema();
    const rows = await sql`
      select id, full_name, email, phone, password_hash, created_at
      from public.client_users
      where email = ${email}
      limit 1
    `;
    if (rows.length === 0) {
      return { ok: false, error: "E-mail ou senha inválidos." };
    }
    const row = rows[0] as {
      id: string;
      full_name: string;
      email: string;
      phone: string;
      password_hash: string;
      created_at: string;
    };

    if (!verifyPassword(input.password, row.password_hash)) {
      return { ok: false, error: "E-mail ou senha inválidos." };
    }

    await sql`
      insert into public.client_sessions (token_hash, user_id, expires_at)
      values (${tokenHash}, ${row.id}::uuid, ${expiresAtIso}::timestamptz)
    `;

    return {
      ok: true,
      user: {
        id: row.id,
        fullName: row.full_name,
        email: row.email,
        phone: row.phone,
        createdAt: String(row.created_at),
      },
      sessionToken: rawToken,
    };
  }

  const users = getLocalUsers();
  let matched: StoredClientUser | null = null;
  for (const u of users.values()) {
    if (u.email === email) {
      matched = u;
      break;
    }
  }
  if (!matched || !verifyPassword(input.password, matched.passwordHash)) {
    return { ok: false, error: "E-mail ou senha inválidos." };
  }

  getLocalSessions().set(tokenHash, {
    tokenHash,
    userId: matched.id,
    expiresAt: Date.now() + SESSION_DURATION_MS,
  });

  return {
    ok: true,
    user: {
      id: matched.id,
      fullName: matched.fullName,
      email: matched.email,
      phone: matched.phone,
      createdAt: matched.createdAt,
    },
    sessionToken: rawToken,
  };
}

export async function getClientBySessionToken(
  rawToken?: string | null
): Promise<PublicClientUser | null> {
  if (!rawToken) return null;
  const tokenHash = hashSessionToken(rawToken);

  const sql = getSql();
  if (sql) {
    await ensureAuthSchema();
    const rows = await sql`
      select u.id, u.full_name, u.email, u.phone, u.created_at
      from public.client_sessions s
      join public.client_users u on u.id = s.user_id
      where s.token_hash = ${tokenHash}
        and s.expires_at > now()
      limit 1
    `;
    if (rows.length === 0) return null;
    const row = rows[0] as {
      id: string;
      full_name: string;
      email: string;
      phone: string;
      created_at: string;
    };
    return {
      id: row.id,
      fullName: row.full_name,
      email: row.email,
      phone: row.phone,
      createdAt: String(row.created_at),
    };
  }

  const session = getLocalSessions().get(tokenHash);
  if (!session || session.expiresAt <= Date.now()) {
    if (session) getLocalSessions().delete(tokenHash);
    return null;
  }
  const user = getLocalUsers().get(session.userId);
  if (!user) return null;
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    createdAt: user.createdAt,
  };
}

export async function revokeSessionToken(rawToken?: string | null): Promise<void> {
  if (!rawToken) return;
  const tokenHash = hashSessionToken(rawToken);
  const sql = getSql();
  if (sql) {
    await ensureAuthSchema();
    await sql`delete from public.client_sessions where token_hash = ${tokenHash}`;
    return;
  }
  getLocalSessions().delete(tokenHash);
}

export async function createPasswordResetToken(
  rawEmail: string
): Promise<{ rawToken: string; fullName: string; email: string } | null> {
  const email = normalizeEmail(rawEmail);
  const rawToken = randomBytes(32).toString("base64url");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAtIso = new Date(Date.now() + RESET_DURATION_MS).toISOString();

  const sql = getSql();
  if (sql) {
    await ensureAuthSchema();
    const rows = await sql`
      select id, full_name, email from public.client_users where email = ${email} limit 1
    `;
    if (rows.length === 0) return null;
    const row = rows[0] as { id: string; full_name: string; email: string };
    await sql`
      insert into public.client_password_resets (token_hash, user_id, expires_at)
      values (${tokenHash}, ${row.id}::uuid, ${expiresAtIso}::timestamptz)
    `;
    return { rawToken, fullName: row.full_name, email: row.email };
  }

  const users = getLocalUsers();
  let matched: StoredClientUser | null = null;
  for (const u of users.values()) {
    if (u.email === email) {
      matched = u;
      break;
    }
  }
  if (!matched) return null;
  getLocalPasswordResets().set(tokenHash, {
    tokenHash,
    userId: matched.id,
    expiresAt: Date.now() + RESET_DURATION_MS,
    usedAt: null,
  });
  return { rawToken, fullName: matched.fullName, email: matched.email };
}

export async function resetClientPasswordWithToken(
  rawToken: string,
  newPassword: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const tokenHash = hashSessionToken(rawToken.trim());
  const nextPasswordHash = hashPassword(newPassword);

  const sql = getSql();
  if (sql) {
    await ensureAuthSchema();
    const rows = await sql`
      select user_id
      from public.client_password_resets
      where token_hash = ${tokenHash}
        and used_at is null
        and expires_at > now()
      limit 1
    `;
    if (rows.length === 0) {
      return {
        ok: false,
        error: "Este link de recuperação expirou ou já foi utilizado. Solicite um novo.",
      };
    }
    const { user_id } = rows[0] as { user_id: string };
    await sql`
      update public.client_users
      set password_hash = ${nextPasswordHash}, updated_at = now()
      where id = ${user_id}::uuid
    `;
    await sql`
      update public.client_password_resets
      set used_at = now()
      where token_hash = ${tokenHash}
    `;
    // Revoga sessões antigas por segurança após troca de senha
    await sql`delete from public.client_sessions where user_id = ${user_id}::uuid`;
    return { ok: true };
  }

  const resets = getLocalPasswordResets();
  const entry = resets.get(tokenHash);
  if (!entry || entry.usedAt !== null || entry.expiresAt <= Date.now()) {
    return {
      ok: false,
      error: "Este link de recuperação expirou ou já foi utilizado. Solicite um novo.",
    };
  }
  const user = getLocalUsers().get(entry.userId);
  if (!user) {
    return { ok: false, error: "Conta não encontrada." };
  }
  user.passwordHash = nextPasswordHash;
  entry.usedAt = Date.now();
  // Limpa sessões antigas desse usuário
  const sessions = getLocalSessions();
  for (const [k, s] of sessions.entries()) {
    if (s.userId === user.id) sessions.delete(k);
  }
  return { ok: true };
}
