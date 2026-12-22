import { getSql, toUuid } from "@/lib/db";
import { loadPlatformSnapshot, saveJourneyDb } from "@/lib/neonRepository";
import { getAgendaSettingsDb, isSlotTakenDb } from "@/lib/agendaDb";
import { DEFAULT_AGENDA, type AgendaSettings } from "@/lib/agenda";
import type { ClientJourneyRecord } from "@/types/platform";

/** Sem banco, só em desenvolvimento, as fichas ficam na memória para testes. */
const memory: Map<string, ClientJourneyRecord> = ((globalThis as Record<string, unknown>).__mcpJourneys ??=
  new Map()) as Map<string, ClientJourneyRecord>;

export const isMcpStoreAvailable = () => Boolean(getSql()) || process.env.NODE_ENV !== "production";

export async function loadJourney(id: string): Promise<ClientJourneyRecord | null> {
  const sql = getSql();
  if (!sql) return memory.get(toUuid(id)) ?? null;
  const snapshot = await loadPlatformSnapshot(sql);
  return snapshot.journeys.find((j) => toUuid(j.id) === toUuid(id)) ?? null;
}

export async function saveJourney(journey: ClientJourneyRecord): Promise<void> {
  const next = { ...journey, updatedAt: new Date().toISOString() };
  const sql = getSql();
  if (!sql) {
    memory.set(toUuid(next.id), next);
    return;
  }
  await saveJourneyDb(sql, next);
}

export async function loadAgenda(): Promise<AgendaSettings> {
  const sql = getSql();
  return sql ? getAgendaSettingsDb(sql) : DEFAULT_AGENDA;
}

export async function isSlotTaken(date: string, time: string): Promise<boolean> {
  const sql = getSql();
  if (sql) return isSlotTakenDb(sql, date, time, toUuid("novo-agendamento"));
  return [...memory.values()].some((j) =>
    j.appointments.some((a) => a.status !== "cancelado" && a.desiredDate === date && a.desiredTime === time)
  );
}
