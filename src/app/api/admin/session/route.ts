import { NextRequest, NextResponse } from "next/server";
import {
  attachAdminCookie,
  clearAdminCookie,
  getAdminFromRequest,
  isAdminConfigured,
  verifyAdminCredentials,
} from "@/lib/adminAuth";
import { guardMutation } from "@/lib/apiGuards";
import { getClientIp, resetRateLimit } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const email = getAdminFromRequest(request);
  return NextResponse.json(
    { admin: Boolean(email), email, configured: isAdminConfigured() },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: NextRequest) {
  const blocked = guardMutation(request, "admin-login", {
    maxAttempts: 5,
    windowMs: 15 * 60_000,
    blockDurationMs: 15 * 60_000,
  });
  if (blocked) return blocked;

  if (!isAdminConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Acesso administrativo ainda não configurado no servidor." },
      { status: 503 }
    );
  }

  let body: { email?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Requisição inválida." }, { status: 400 });
  }
  const email = typeof body.email === "string" ? body.email : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!verifyAdminCredentials(email, password)) {
    return NextResponse.json({ ok: false, error: "E-mail ou senha incorretos." }, { status: 401 });
  }

  resetRateLimit(`admin-login:${getClientIp(request)}`);
  const res = NextResponse.json({ ok: true, email: email.trim().toLowerCase() });
  attachAdminCookie(res);
  return res;
}

export async function DELETE(request: NextRequest) {
  const blocked = guardMutation(request, "admin-logout");
  if (blocked) return blocked;
  const res = NextResponse.json({ ok: true });
  clearAdminCookie(res);
  return res;
}
