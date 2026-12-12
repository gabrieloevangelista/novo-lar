import { NextRequest, NextResponse } from "next/server";
import { getSql, toUuid } from "@/lib/db";
import { findJourneyIdByProtocolDb, loadPlatformSnapshot } from "@/lib/neonRepository";
import { attachOwnedJourney, contactMatches } from "@/lib/journeyOwnership";
import { guardMutation } from "@/lib/apiGuards";

export const dynamic = "force-dynamic";

/**
 * Retomada de ficha: exige o protocolo E o e-mail ou WhatsApp cadastrado.
 * Limite de tentativas por IP para impedir varredura de protocolos.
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
    const body = (await request.json()) as { protocol?: unknown; contact?: unknown };
    const protocol = typeof body.protocol === "string" ? body.protocol.trim() : "";
    const contact = typeof body.contact === "string" ? body.contact.trim() : "";
    if (!protocol || !contact || protocol.length > 40 || contact.length > 120) {
      return NextResponse.json(
        { ok: false, error: "Informe o protocolo e o e-mail ou WhatsApp cadastrado." },
        { status: 400 }
      );
    }

    const journeyId = await findJourneyIdByProtocolDb(sql, protocol);
    if (!journeyId) return notFound;

    const snapshot = await loadPlatformSnapshot(sql);
    const journey = snapshot.journeys.find((j) => toUuid(j.id) === toUuid(journeyId));
    if (!journey || !contactMatches(contact, journey.client)) return notFound;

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
