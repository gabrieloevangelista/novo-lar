import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { getBookedTimesDb } from "@/lib/neonRepository";
import { checkRateLimit, getClientIp } from "@/lib/security";
import { DEFAULT_AGENDA, sanitizeAgenda } from "@/lib/agenda";
import { getAgendaSettingsDb, saveAgendaSettingsDb } from "@/lib/agendaDb";
import { getAdminFromRequest } from "@/lib/adminAuth";
import { forbidden, guardMutation } from "@/lib/apiGuards";

export const dynamic = "force-dynamic";

/**
 * Configuração da agenda e horários já reservados numa data.
 * Devolve só os horários, nunca quem reservou.
 */
export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get("date") || "";
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ times: [] }, { status: 400 });
  }
  const rl = checkRateLimit(`booked-times:${getClientIp(request)}`, {
    maxAttempts: 60,
    windowMs: 60_000,
    blockDurationMs: 60_000,
  });
  if (!rl.allowed) return NextResponse.json({ times: [] }, { status: 429 });

  const sql = getSql();
  if (!sql) return NextResponse.json({ times: [], settings: DEFAULT_AGENDA, persisted: false });
  try {
    const [times, settings] = await Promise.all([
      date ? getBookedTimesDb(sql, date) : Promise.resolve([]),
      getAgendaSettingsDb(sql),
    ]);
    return NextResponse.json(
      { times, settings, persisted: true },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json({ times: [] }, { status: 500 });
  }
}

/** Só a equipe altera os dias, horários e datas bloqueadas. */
export async function PUT(request: NextRequest) {
  const blocked = guardMutation(request, "agenda-settings");
  if (blocked) return blocked;
  if (!getAdminFromRequest(request)) return forbidden();

  const sql = getSql();
  if (!sql) return NextResponse.json({ ok: false, skipped: true });
  try {
    const body = (await request.json()) as { settings?: unknown };
    const settings = sanitizeAgenda(body.settings);
    await saveAgendaSettingsDb(sql, settings);
    return NextResponse.json({ ok: true, settings });
  } catch (error) {
    console.error("[Neon agenda error]", error instanceof Error ? error.message : "erro");
    return NextResponse.json({ ok: false, error: "Erro ao salvar a agenda." }, { status: 500 });
  }
}
