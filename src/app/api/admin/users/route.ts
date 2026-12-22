import { NextRequest, NextResponse } from "next/server";
import { getAdminFromRequest } from "@/lib/adminAuth";
import { saveAdmin, validateAdminInput } from "@/lib/adminDb";
import { forbidden, guardMutation } from "@/lib/apiGuards";

export const dynamic = "force-dynamic";

/** Um administrador cria outro acesso ou troca uma senha. */
export async function POST(request: NextRequest) {
  const blocked = guardMutation(request, "admin-users", {
    maxAttempts: 10,
    windowMs: 15 * 60_000,
    blockDurationMs: 15 * 60_000,
  });
  if (blocked) return blocked;
  if (!getAdminFromRequest(request)) return forbidden();

  const body = (await request.json().catch(() => ({}))) as { email?: unknown; password?: unknown };
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const problem = validateAdminInput(email, password);
  if (problem) return NextResponse.json({ ok: false, error: problem }, { status: 400 });

  try {
    await saveAdmin(email, password);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[admin users]", error instanceof Error ? error.message : "erro");
    return NextResponse.json({ ok: false, error: "Não foi possível salvar." }, { status: 500 });
  }
}
