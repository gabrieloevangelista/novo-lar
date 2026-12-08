import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, createClientAccount } from "@/lib/clientAuth";
import {
  checkRateLimit,
  getClientIp,
  isBotHoneypotTriggered,
  isSameOriginRequest,
  validateStrongPassword,
} from "@/lib/security";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  try {
    if (!isSameOriginRequest(req)) {
      return NextResponse.json({ error: "Origem da requisição não permitida." }, { status: 403 });
    }

    const ip = getClientIp(req);
    const rate = checkRateLimit(`register:ip:${ip}`, {
      maxAttempts: 5,
      windowMs: 60 * 60 * 1000,
      blockDurationMs: 60 * 60 * 1000,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        { error: "Limite de cadastros temporariamente atingido. Tente novamente mais tarde." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
      );
    }

    const body = (await req.json()) as {
      fullName?: string;
      email?: string;
      phone?: string;
      password?: string;
      lgpdAccepted?: boolean;
      website?: string;
    };

    if (isBotHoneypotTriggered(body.website)) {
      return NextResponse.json({ error: "Acesso bloqueado por proteção anti-bot." }, { status: 400 });
    }

    const fullName = (body.fullName || "").trim();
    const email = (body.email || "").trim();
    const phone = (body.phone || "").trim();
    const password = body.password || "";

    if (fullName.length < 3 || fullName.length > 120) {
      return NextResponse.json(
        { error: "Informe seu nome completo." },
        { status: 400 }
      );
    }
    if (!EMAIL_REGEX.test(email) || email.length > 160) {
      return NextResponse.json(
        { error: "Informe um endereço de e-mail válido." },
        { status: 400 }
      );
    }
    const passwordError = validateStrongPassword(password);
    if (passwordError) {
      return NextResponse.json({ error: passwordError }, { status: 400 });
    }
    if (!body.lgpdAccepted) {
      return NextResponse.json(
        { error: "É necessário concordar com a Política de Privacidade (LGPD) e os Termos de Uso." },
        { status: 400 }
      );
    }

    const result = await createClientAccount({
      fullName,
      email,
      phone,
      password,
    });

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 409 });
    }

    const res = NextResponse.json({ user: result.user }, { status: 201 });
    attachSessionCookie(res, result.sessionToken);
    return res;
  } catch (err) {
    console.error("[auth/register]", err);
    return NextResponse.json(
      { error: "Não foi possível criar sua conta agora. Tente novamente." },
      { status: 500 }
    );
  }
}
