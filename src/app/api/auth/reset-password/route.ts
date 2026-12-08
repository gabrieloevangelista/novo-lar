import { NextRequest, NextResponse } from "next/server";
import { resetClientPasswordWithToken } from "@/lib/clientAuth";
import {
  checkRateLimit,
  getClientIp,
  isSameOriginRequest,
  validateStrongPassword,
} from "@/lib/security";

export async function POST(req: NextRequest) {
  try {
    if (!isSameOriginRequest(req)) {
      return NextResponse.json({ error: "Origem da requisição não permitida." }, { status: 403 });
    }

    const ip = getClientIp(req);
    const rate = checkRateLimit(`reset:ip:${ip}`, {
      maxAttempts: 5,
      windowMs: 15 * 60 * 1000,
      blockDurationMs: 15 * 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Muitas tentativas de redefinição. Aguarde alguns minutos." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const body = (await req.json()) as { token?: string; password?: string };
    const token = (body.token || "").trim();
    const password = body.password || "";

    if (!token) {
      return NextResponse.json(
        { error: "Link de recuperação inválido ou ausente." },
        { status: 400 }
      );
    }

    const passwordError = validateStrongPassword(password);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }

    const result = await resetClientPasswordWithToken(token, password);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json(
      { ok: true, message: "Senha redefinida com sucesso! Você já pode entrar com a nova senha." },
      { status: 200 }
    );
  } catch (err) {
    console.error("[auth/reset-password]", err);
    return NextResponse.json(
      { error: "Não foi possível redefinir sua senha agora. Tente novamente." },
      { status: 500 }
    );
  }
}
