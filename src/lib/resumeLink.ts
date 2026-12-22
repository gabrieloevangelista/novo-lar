import { signPayload, verifyPayload } from "@/lib/signedCookies";

export const RESUME_LINK_MINUTES = 30;

export function createResumeToken(journeyId: string): string | null {
  return signPayload("resume-link", {
    j: journeyId,
    exp: Date.now() + RESUME_LINK_MINUTES * 60_000,
  });
}

/** Devolve o id da ficha quando o link é autêntico e ainda está no prazo. */
export function readResumeToken(token: string): string | null {
  const payload = verifyPayload<{ j: string; exp: number }>("resume-link", token);
  return payload && payload.exp > Date.now() ? payload.j : null;
}

/** O acesso só por e-mail depende do serviço de envio (Resend). Em desenvolvimento o link volta na resposta. */
export function isResumeLinkAvailable(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim()) || process.env.NODE_ENV !== "production";
}

export async function sendResumeEmail(to: string, url: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY?.trim();
  if (!key) return false;
  const from = process.env.AUTH_FROM_EMAIL?.trim() || "Novo Lar <onboarding@resend.dev>";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [to],
        subject: "Seu acesso à jornada | Novo Lar",
        html: `
          <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #182932; max-width: 520px; margin: 0 auto; padding: 24px;">
            <h2 style="font-weight: 500;">Continue de onde parou</h2>
            <p style="font-size: 14px; line-height: 1.6;">Recebemos um pedido para retomar a sua jornada no <strong>Novo Lar</strong>.</p>
            <p style="margin: 24px 0;"><a href="${url}" style="display: inline-block; background: #182932; color: #ffffff; text-decoration: none; padding: 12px 22px; border-radius: 8px; font-size: 13px; font-weight: 600;">Abrir minha jornada</a></p>
            <p style="font-size: 12px; color: #64748b;">O link vale por ${RESUME_LINK_MINUTES} minutos. Se você não pediu, ignore este e-mail.</p>
          </div>`,
      }),
    });
    if (!res.ok) console.warn("[resume-link] Resend recusou o envio:", res.status);
    return res.ok;
  } catch {
    console.warn("[resume-link] falha ao chamar o Resend");
    return false;
  }
}
