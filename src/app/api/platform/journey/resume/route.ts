import { NextRequest, NextResponse } from "next/server";
import { getSql, toUuid } from "@/lib/db";
import {
  findJourneyIdByEmailDb,
  findJourneyIdByProtocolDb,
  loadPlatformSnapshot,
} from "@/lib/neonRepository";
import {
  createResumeToken,
  isResumeLinkAvailable,
  readResumeToken,
  sendResumeEmail,
} from "@/lib/resumeLink";
import { checkRateLimit } from "@/lib/security";
import { attachOwnedJourney, contactMatches } from "@/lib/journeyOwnership";
import { guardMutation } from "@/lib/apiGuards";

export const dynamic = "force-dynamic";

/** Diz à tela se o acesso só por e-mail está ativo. */
export async function GET() {
  return NextResponse.json({ emailLink: Boolean(getSql()) && isResumeLinkAvailable() });
}

/**
 * Retomada de ficha, de três formas:
 * protocolo + e-mail ou WhatsApp; só e-mail (envia um link); ou o token desse link.
 * O e-mail sozinho nunca abre a ficha na tela, porque ela tem CPF, telefone e arquivos.
 * Limite de tentativas por IP para impedir varredura.
 */
export async function POST(request: NextRequest) {
  const blocked = guardMutation(request, "journey-resume", {
    maxAttempts: 8,
    windowMs: 15 * 60_000,
    blockDurationMs: 30 * 60_000,
  });
  if (blocked) return blocked;

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ ok: false, skipped: true });
  }

  const notFound = NextResponse.json(
    { ok: false, error: "Não encontramos uma ficha com esse protocolo e contato." },
    { status: 404 }
  );

  try {
    const body = (await request.json()) as {
      protocol?: unknown;
      contact?: unknown;
      token?: unknown;
    };
    const protocol = typeof body.protocol === "string" ? body.protocol.trim() : "";
    const contact = typeof body.contact === "string" ? body.contact.trim() : "";
    const token = typeof body.token === "string" ? body.token : "";

    let journeyId: string | null;
    if (token) {
      journeyId = token.length <= 600 ? readResumeToken(token) : null;
    } else {
      if (!contact || protocol.length > 40 || contact.length > 120) {
        return NextResponse.json(
          { ok: false, error: "Informe o e-mail cadastrado, com ou sem o protocolo." },
          { status: 400 }
        );
      }
      if (!protocol) {
        return requestLink(request, sql, contact);
      }
      journeyId = await findJourneyIdByProtocolDb(sql, protocol);
    }
    if (!journeyId) return notFound;

    const snapshot = await loadPlatformSnapshot(sql);
    const journey = snapshot.journeys.find((j) => toUuid(j.id) === toUuid(journeyId));
    if (!journey || (!token && !contactMatches(contact, journey.client))) return notFound;

    const res = NextResponse.json(
      {
        ok: true,
        journey,
        purchaseInterests: snapshot.purchaseInterests.filter(
          (i) => toUuid(i.journeyId) === toUuid(journey.id)
        ),
      },
      { headers: { "Cache-Control": "private, no-store" } }
    );
    attachOwnedJourney(res, request, toUuid(journey.id));
    return res;
  } catch (error) {
    console.error("[Neon resume error]", error instanceof Error ? error.message : "erro");
    return NextResponse.json({ ok: false, error: "Erro ao retomar a ficha." }, { status: 500 });
  }
}

async function requestLink(
  request: NextRequest,
  sql: NonNullable<ReturnType<typeof getSql>>,
  contact: string
) {
  const email = contact.toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { ok: false, error: "Sem o protocolo, informe o e-mail cadastrado." },
      { status: 400 }
    );
  }
  if (!isResumeLinkAvailable()) {
    return NextResponse.json(
      { ok: false, error: "O acesso por e-mail ainda não está ativo. Informe o protocolo." },
      { status: 503 }
    );
  }
  const limit = checkRateLimit(`resume-link:${email}`, {
    maxAttempts: 3,
    windowMs: 30 * 60_000,
    blockDurationMs: 30 * 60_000,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      { ok: false, error: "Já enviamos links para este e-mail. Aguarde alguns minutos." },
      { status: 429 }
    );
  }

  // A resposta é a mesma existindo ou não a ficha, para não revelar quem é cliente
  let devUrl: string | undefined;
  const journeyId = await findJourneyIdByEmailDb(sql, email);
  const token = journeyId ? createResumeToken(journeyId) : null;
  if (token) {
    const url = `${request.nextUrl.origin}/retomar?token=${encodeURIComponent(token)}`;
    const sent = await sendResumeEmail(email, url);
    if (!sent && process.env.NODE_ENV !== "production") devUrl = url;
  }
  return NextResponse.json({ ok: true, linkRequested: true, devUrl });
}
