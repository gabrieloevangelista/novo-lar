import { NextRequest, NextResponse } from "next/server";
import { attachAdminCookie, clearAdminCookie, getAdminFromRequest } from "@/lib/adminAuth";
import {
  checkAdminPassword,
  countAdmins,
  isSetupCode,
  saveAdmin,
  validateAdminInput,
} from "@/lib/adminDb";
import { guardMutation } from "@/lib/apiGuards";
import { getClientIp, resetRateLimit } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const email = getAdminFromRequest(request);
  let needsSetup = false;
  try {
    needsSetup = (await countAdmins()) === 0;
  } catch (error) {
    console.error("[admin]", error instanceof Error ? error.message : "erro");
  }
  return NextResponse.json(
    { admin: Boolean(email), email, needsSetup },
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

  let body: { email?: unknown; password?: unknown; code?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Requisição inválida." }, { status: 400 });
  }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const code = typeof body.code === "string" ? body.code : "";
  const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status });

  try {
    // Primeiro acesso: cria o administrador, só com o código e só enquanto não houver nenhum
    if ((await countAdmins()) === 0) {
      if (!isSetupCode(code)) return fail("Código de primeiro acesso incorreto.", 401);
      const problem = validateAdminInput(email, password);
      if (problem) return fail(problem, 400);
      await saveAdmin(email, password);
    } else if (!(await checkAdminPassword(email, password))) {
      return fail("E-mail ou senha incorretos.", 401);
    }
  } catch (error) {
    console.error("[admin]", error instanceof Error ? error.message : "erro");
    return fail("Não foi possível entrar agora.", 500);
  }

  resetRateLimit(`admin-login:${getClientIp(request)}`);
  const res = NextResponse.json({ ok: true, email });
  attachAdminCookie(res, email);
  return res;
}

export async function DELETE(request: NextRequest) {
  const blocked = guardMutation(request, "admin-logout");
  if (blocked) return blocked;
  const res = NextResponse.json({ ok: true });
  clearAdminCookie(res);
  return res;
}
