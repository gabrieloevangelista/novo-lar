import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { deleteJourneyDb, saveJourneyDb } from "@/lib/neonRepository";
import type { ClientJourneyRecord } from "@/types/platform";

export async function POST(request: NextRequest) {
  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ ok: false, skipped: true });
  }

  try {
    const body = (await request.json()) as { journey?: ClientJourneyRecord };
    if (!body.journey?.id) {
      return NextResponse.json({ ok: false, error: "Jornada inválida." }, { status: 400 });
    }
    await saveJourneyDb(sql, body.journey);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[Neon saveJourney error]", error);
    return NextResponse.json(
      { ok: false, error: "Erro ao salvar jornada no Neon." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ ok: false, skipped: true });
  }

  try {
    const body = (await request.json()) as { journeyId?: string };
    if (!body.journeyId) {
      return NextResponse.json({ ok: false, error: "ID da ficha inválido." }, { status: 400 });
    }
    await deleteJourneyDb(sql, body.journeyId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[Neon deleteJourney error]", error);
    return NextResponse.json(
      { ok: false, error: "Erro ao excluir ficha no Neon." },
      { status: 500 }
    );
  }
}
