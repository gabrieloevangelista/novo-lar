import { NextRequest, NextResponse } from "next/server";
import { getSql, toUuid } from "@/lib/db";
import {
  deleteJourneyDb,
  getAppointmentDatesDb,
  getJourneyIdentityDb,
  saveJourneyDb,
} from "@/lib/neonRepository";
import type { ClientJourneyRecord } from "@/types/platform";
import { getAdminFromRequest } from "@/lib/adminAuth";
import {
  attachOwnedJourney,
  detachOwnedJourney,
  getOwnedJourneyIds,
  legacyClaimMatches,
} from "@/lib/journeyOwnership";
import { forbidden, guardMutation } from "@/lib/apiGuards";
import { isPastIsoDate } from "@/lib/dates";
import { slotsForDate } from "@/lib/agenda";
import { getAgendaSettingsDb, isSlotTakenDb } from "@/lib/agendaDb";

export async function POST(request: NextRequest) {
  const blocked = guardMutation(request, "journey-save");
  if (blocked) return blocked;

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ ok: false, skipped: true });
  }

  try {
    const body = (await request.json()) as { journey?: ClientJourneyRecord };
    const journey = body.journey;
    if (!journey?.id || typeof journey.id !== "string" || !journey.client) {
      return NextResponse.json({ ok: false, error: "Jornada inválida." }, { status: 400 });
    }

    const isAdmin = Boolean(getAdminFromRequest(request));
    const journeyUuid = toUuid(journey.id);
    const owned = getOwnedJourneyIds(request).includes(journeyUuid);

    const startDate = journey.schedulePlan?.desiredStartDate;
    const needsLookup = (!isAdmin && !owned) || isPastIsoDate(startDate);
    const existing = needsLookup ? await getJourneyIdentityDb(sql, journey.id) : null;

    if (!isAdmin && !owned) {
      // Ficha que já existe no banco e não pertence a este navegador não pode ser sobrescrita
      if (existing && !legacyClaimMatches(existing, journey.client)) {
        return forbidden("Esta ficha pertence a outro acesso. Retome com seu protocolo.");
      }
    }

    // Data de início só de hoje em diante (fichas antigas mantêm a data que já tinham)
    if (isPastIsoDate(startDate) && existing?.desiredStartDate !== startDate) {
      return NextResponse.json(
        { ok: false, error: "A data de início não pode ser anterior a hoje." },
        { status: 400 }
      );
    }

    // Reunião nova (ou com data alterada) só de hoje em diante
    const pastAppointments = (journey.appointments || []).filter((a) =>
      isPastIsoDate(a.desiredDate)
    );
    if (pastAppointments.length > 0 && !isAdmin) {
      const stored = await getAppointmentDatesDb(sql, journey.id);
      const invalid = pastAppointments.some((a) => stored.get(toUuid(a.id)) !== a.desiredDate);
      if (invalid) {
        return NextResponse.json(
          { ok: false, error: "A data da reunião não pode ser anterior a hoje." },
          { status: 400 }
        );
      }
    }

    // Sem conflito de horário: reunião nova ou remarcada precisa estar livre e dentro da agenda.
    // A que não couber fica de fora, sem impedir o restante da ficha de ser salvo.
    const rejectedAppointments: string[] = [];
    const active = (journey.appointments || []).filter((a) => a.status !== "cancelado");
    if (active.length > 0) {
      const settings = await getAgendaSettingsDb(sql);
      const stored = await getAppointmentDatesDb(sql, journey.id);
      const seen = new Set<string>();
      for (const appt of active) {
        const key = `${appt.desiredDate} ${appt.desiredTime}`;
        const isNew = stored.get(toUuid(appt.id)) !== appt.desiredDate;
        const conflict =
          seen.has(key) ||
          (await isSlotTakenDb(sql, appt.desiredDate, appt.desiredTime, toUuid(appt.id))) ||
          (isNew && !slotsForDate(settings, appt.desiredDate).includes(appt.desiredTime));
        if (isNew && conflict) rejectedAppointments.push(appt.id);
        else seen.add(key);
      }
    }

    await saveJourneyDb(sql, {
      ...journey,
      appointments: (journey.appointments || []).filter(
        (a) => !rejectedAppointments.includes(a.id)
      ),
    }, { team: isAdmin });
    const res = NextResponse.json({ ok: true, rejectedAppointments });
    if (!isAdmin) attachOwnedJourney(res, request, journeyUuid);
    return res;
  } catch (error) {
    console.error("[Neon saveJourney error]", error instanceof Error ? error.message : "erro");
    return NextResponse.json(
      { ok: false, error: "Erro ao salvar jornada no Neon." },
      { status: 500 }
    );
  }
}

/** Exclusão LGPD: o titular apaga a própria ficha; a equipe apaga qualquer uma pelo painel. */
export async function DELETE(request: NextRequest) {
  const blocked = guardMutation(request, "journey-delete");
  if (blocked) return blocked;

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ ok: false, skipped: true });
  }

  try {
    const body = (await request.json()) as { journeyId?: string };
    if (!body.journeyId || typeof body.journeyId !== "string") {
      return NextResponse.json({ ok: false, error: "ID da ficha inválido." }, { status: 400 });
    }
    const journeyUuid = toUuid(body.journeyId);
    const isAdmin = Boolean(getAdminFromRequest(request));
    const owned = getOwnedJourneyIds(request).includes(journeyUuid);
    if (!isAdmin && !owned) {
      return forbidden();
    }

    await deleteJourneyDb(sql, body.journeyId);
    const res = NextResponse.json({ ok: true });
    if (owned) detachOwnedJourney(res, request, journeyUuid);
    return res;
  } catch (error) {
    console.error("[Neon deleteJourney error]", error instanceof Error ? error.message : "erro");
    return NextResponse.json(
      { ok: false, error: "Erro ao excluir ficha no Neon." },
      { status: 500 }
    );
  }
}
