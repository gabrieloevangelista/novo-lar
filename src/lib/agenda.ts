/** Agenda de atendimento: horários no fuso de Brasília (America/Sao_Paulo). */
export interface AgendaSettings {
  /** Horários oferecidos em um dia de atendimento, no formato HH:mm. */
  slots: string[];
  /** Dias da semana com atendimento (0 = domingo ... 6 = sábado). */
  weekdays: number[];
  /** Datas sem atendimento (AAAA-MM-DD). */
  blockedDates: string[];
  /** Nome de quem atende a orientação financeira (vazio = "especialista financeiro"). */
  financeSpecialist: string;
}

export const DEFAULT_AGENDA: AgendaSettings = {
  slots: ["09:00", "10:30", "14:00", "15:30", "17:00"],
  weekdays: [0, 1, 2, 3, 4, 5, 6],
  blockedDates: [],
  financeSpecialist: "",
};

/** Usado só quando não há banco configurado (desenvolvimento local). */
export const AGENDA_STORAGE_KEY = "novo-lar:agenda-settings";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Aceita qualquer entrada e devolve uma configuração válida. */
export function sanitizeAgenda(input: unknown): AgendaSettings {
  const raw = (input && typeof input === "object" ? input : {}) as Partial<AgendaSettings>;
  const unique = <T,>(list: T[]) => [...new Set(list)].sort();
  return {
    slots: Array.isArray(raw.slots)
      ? unique(raw.slots.filter((s) => typeof s === "string" && TIME.test(s))).slice(0, 48)
      : DEFAULT_AGENDA.slots,
    weekdays: Array.isArray(raw.weekdays)
      ? unique(raw.weekdays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))
      : DEFAULT_AGENDA.weekdays,
    blockedDates: Array.isArray(raw.blockedDates)
      ? unique(raw.blockedDates.filter((d) => typeof d === "string" && DATE.test(d))).slice(0, 730)
      : [],
    financeSpecialist:
      typeof raw.financeSpecialist === "string" ? raw.financeSpecialist.trim().slice(0, 80) : "",
  };
}

/** Horários oferecidos numa data (vazio se o dia não tem atendimento). */
export function slotsForDate(settings: AgendaSettings, date: string): string[] {
  if (!DATE.test(date) || settings.blockedDates.includes(date)) return [];
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
  return settings.weekdays.includes(weekday) ? settings.slots : [];
}
