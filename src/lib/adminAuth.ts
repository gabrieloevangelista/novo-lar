import type { NextRequest, NextResponse } from "next/server";
import { safeEqualText, signPayload, verifyPayload } from "@/lib/signedCookies";

export const ADMIN_COOKIE_NAME = "novolar_admin";
const ADMIN_SESSION_HOURS = 8;

interface AdminTokenPayload {
  e: string;
  exp: number;
}

function adminEmail(): string | null {
  return process.env.ADMIN_EMAIL?.trim().toLowerCase() || null;
}

/** O painel só funciona quando e-mail, senha e segredo de sessão estão configurados na Vercel. */
export function isAdminConfigured(): boolean {
  return Boolean(
    adminEmail() &&
      (process.env.ADMIN_PASSWORD?.length ?? 0) >= 12 &&
      (process.env.ADMIN_SESSION_SECRET?.trim().length ?? 0) >= 32
  );
}

export function verifyAdminCredentials(email: string, password: string): boolean {
  if (!isAdminConfigured()) return false;
  const okEmail = safeEqualText(email.trim().toLowerCase(), adminEmail()!);
  const okPassword = safeEqualText(password, process.env.ADMIN_PASSWORD!);
  return okEmail && okPassword;
}

export function attachAdminCookie(res: NextResponse): void {
  const token = signPayload("admin", {
    e: adminEmail() ?? "",
    exp: Date.now() + ADMIN_SESSION_HOURS * 3600 * 1000,
  } satisfies AdminTokenPayload);
  if (!token) return;
  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: ADMIN_SESSION_HOURS * 3600,
  });
}

export function clearAdminCookie(res: NextResponse): void {
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}

/** Retorna o e-mail do admin quando a requisição traz uma sessão administrativa válida. */
export function getAdminFromRequest(req: NextRequest): string | null {
  if (!isAdminConfigured()) return null;
  const payload = verifyPayload<AdminTokenPayload>(
    "admin",
    req.cookies.get(ADMIN_COOKIE_NAME)?.value
  );
  if (!payload || payload.exp < Date.now()) return null;
  if (payload.e !== adminEmail()) return null;
  return payload.e;
}
