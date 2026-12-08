import { NextRequest, NextResponse } from "next/server";
import { createPasswordResetToken, normalizeEmail } from "@/lib/clientAuth";
import {
  checkRateLimit,
  getClientIp,
  isBotHoneypotTriggered,
  isSameOriginRequest,
} from "@/lib/security";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  try {
    if (!isSameOriginRequest(req)) {
      return NextResponse.json({ error: "Origem da requisição não permitida." }, { status: 403 });
    }

    const body = (await req.json()) as { email?: string; website?: string };
    if (isBotHoneypotTriggered(body.website)) {
      return NextResponse.json({ error: "Acesso bloqueado por proteção anti-bot." }, { status: 400 });
    }

    const email = (body.email || "").trim();
    if (!EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { error: "Informe um endereço de e-mail válido." },
        { status: 400 }
      );
    }

    const ip = getClientIp(req);
    const ipRate = checkRateLimit(`forgot:ip:${ip}`, {
      maxAttempts: 5,
      windowMs: 15 * 60 * 1000,
      blockDurationMs: 15 * 60 * 1000,
    });
    const emailRate = checkRateLimit(`forgot:email:${normalizeEmail(email)}`, {
      maxAttempts: 3,
      windowMs: 30 * 60 * 1000,
      blockDurationMs: 30 * 60 * 1000,
    });
    if (!ipRate.allowed || !emailRate.allowed) {
      const retry = !ipRate.allowed ? ipRate.retryAfterSeconds : !emailRate.allowed ? emailRate.retryAfterSeconds : 900;
      return NextResponse.json(
        { error: "Muitas solicitações de recuperação. Aguarde alguns minutos e tente novamente." },
        { status: 429, headers: { "Retry-After": String(retry) } }
      );
    }

    const origin = req.nextUrl.origin;
    const tokenInfo = await createPasswordResetToken(email);

    let emailSent = false;
    let devResetUrl: string | undefined;

    if (tokenInfo) {
      const resetUrl = `${origin}/redefinir-senha?token=${encodeURIComponent(tokenInfo.rawToken)}`;

      const resendKey = process.env.RESEND_API_KEY?.trim();
      const fromEmail = process.env.AUTH_FROM_EMAIL?.trim() || "Novo Lar <onboarding@resend.dev>";

      if (resendKey) {
        try {
          const emailRes = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${resendKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: fromEmail,
              to: [tokenInfo.email],
              subject: "Redefinição de senha — Novo Lar",
              html: `
                <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #182932; max-width: 520px; margin: 0 auto; padding: 24px;">
                  <h2 style="font-weight: 500; margin-bottom: 12px;">Redefinição de senha</h2>
                  <p style="font-size: 14px; line-height: 1.6; color: #475569;">
                    Olá, ${tokenInfo.fullName.split(" ")[0]}. Recebemos uma solicitação para redefinir a senha da sua conta na <strong>Novo Lar</strong>.
                  </p>
                  <p style="margin: 24px 0;">
                    <a href="${resetUrl}" style="display: inline-block; background: #182932; color: #ffffff; text-decoration: none; padding: 12px 22px; border-radius: 8px; font-size: 13px; font-weight: 600;">
                      Criar nova senha
                    </a>
                  </p>
                  <p style="font-size: 12px; color: #64748b; line-height: 1.5;">
                    Este link expira em 30 minutos e só pode ser utilizado uma vez. Se você não solicitou esta alteração, ignore este e-mail com segurança.
                  </p>
                </div>
              `,
            }),
          });
          emailSent = emailRes.ok;
          if (!emailRes.ok) {
            const errText = await emailRes.text().catch(() => "");
            console.warn("[auth/forgot-password] Resend rejected:", emailRes.status, errText);
          }
        } catch (err) {
          console.warn("[auth/forgot-password] Resend error:", err);
        }
      }

      if (!emailSent && process.env.NODE_ENV !== "production") {
        devResetUrl = resetUrl;
      }
    }

    return NextResponse.json(
      {
        ok: true,
        message:
          "Se houver uma conta cadastrada com este e-mail, enviamos um link seguro para redefinir sua senha (válido por 30 minutos).",
        emailSent,
        devResetUrl,
      },
      { status: 200 }
    );
  } catch (err) {
    console.error("[auth/forgot-password]", err);
    return NextResponse.json(
      { error: "Não foi possível processar a recuperação agora. Tente novamente." },
      { status: 500 }
    );
  }
}
