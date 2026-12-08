import { NextRequest, NextResponse } from "next/server";
import { attachSessionCookie, authenticateClient, normalizeEmail } from "@/lib/clientAuth";
import {
  checkRateLimit,
  getClientIp,
  isBotHoneypotTriggered,
  isSameOriginRequest,
  resetRateLimit,
} from "@/lib/security";

export async function POST(req: NextRequest) {
  try {
    if (!isSameOriginRequest(req)) {
      return NextResponse.json({ error: "Origem da requisição não permitida." }, { status: 403 });
    }

    const body = (await req.json()) as {
      email?: string;
      password?: string;
      website?: string;
    };

    if (isBotHoneypotTriggered(body.website)) {
      return NextResponse.json({ error: "Acesso bloqueado por proteção anti-bot." }, { status: 400 });
    }

    const email = (body.email || "").trim();
    const password = body.password || "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Informe seu e-mail e senha." },
        { status: 400 }
      );
    }

    const ip = getClientIp(req);
    const ipLimit = checkRateLimit(`login:ip:${ip}`, {
      maxAttempts: 12,
      windowMs: 15 * 60 * 1000,
      blockDurationMs: 15 * 60 * 1000,
    });
    if (!ipLimit.allowed) {
      return NextResponse.json(
        {
          error: `Muitas tentativas consecutivas. Por segurança, aguarde ${Math.ceil(
            ipLimit.retryAfterSeconds / 60
          )} minuto(s) para tentar novamente.`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
        }
      );
    }

    const accountKey = `login:acct:${ip}:${normalizeEmail(email)}`;
    const acctLimit = checkRateLimit(accountKey, {
      maxAttempts: 5,
      windowMs: 15 * 60 * 1000,
      blockDurationMs: 15 * 60 * 1000,
    });
    if (!acctLimit.allowed) {
      return NextResponse.json(
        {
          error: `Conta temporariamente bloqueada por excesso de tentativas. Aguarde ${Math.ceil(
            acctLimit.retryAfterSeconds / 60
          )} minuto(s) ou utilize "Esqueci minha senha".`,
        },
        {
          status: 429,
          headers: { "Retry-After": String(acctLimit.retryAfterSeconds) },
        }
      );
    }

    const result = await authenticateClient({ email, password });
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 401 });
    }

    // Limpa o contador de falhas após login bem-sucedido
    resetRateLimit(accountKey);

    const res = NextResponse.json({ user: result.user }, { status: 200 });
    attachSessionCookie(res, result.sessionToken);
    return res;
  } catch (err) {
    console.error("[auth/login]", err);
    return NextResponse.json(
      { error: "Não foi possível entrar agora. Tente novamente." },
      { status: 500 }
    );
  }
}
