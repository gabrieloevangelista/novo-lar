import type { NextRequest, NextResponse } from "next/server";
import { signPayload, verifyPayload } from "@/lib/signedCookies";

export const ADMIN_COOKIE_NAME = "novolar_admin";
const ADMIN_SESSION_HOURS = 8;

interface AdminTokenPayload {
  e: string;
  exp: number;
}

/** As contas ficam no banco (adminDb). Aqui só a sessão, assinada no servidor. */
export function attachAdminCookie(res: NextResponse, email: string): void {
  const token = signPayload("admin", {
    e: email,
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
  const payload = verifyPayload<AdminTokenPayload>(
    "admin",
    req.cookies.get(ADMIN_COOKIE_NAME)?.value
  );
  if (!payload || payload.exp < Date.now()) return null;
  return payload.e;
}
