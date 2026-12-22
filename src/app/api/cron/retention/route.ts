import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { deleteJourneyDb } from "@/lib/neonRepository";
import { purgeExpired } from "@/lib/retention";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Chamada uma vez por dia pela Vercel (vercel.json). Só apaga o que já venceu, então repetir
 * não muda nada. Com CRON_SECRET definido na Vercel, só ela consegue chamar.
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 403 });
  }
  // Sem conferir origem: o agendador não manda esse cabeçalho
  const limit = checkRateLimit(`retention:${getClientIp(request)}`, { maxAttempts: 3, windowMs: 60 * 60_000, blockDurationMs: 60 * 60_000 });
  if (!limit.allowed) return NextResponse.json({ ok: false }, { status: 429 });

  const sql = getSql();
  if (!sql) return NextResponse.json({ ok: true, skipped: "sem banco" });
  try {
    const done = await purgeExpired(sql, (id) => deleteJourneyDb(sql, id));
    console.log("[retention]", JSON.stringify(done));
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[retention]", error instanceof Error ? error.message : "erro");
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
