import {
  AGENDA_STORAGE_KEY,
  DEFAULT_AGENDA,
  sanitizeAgenda,
  type AgendaSettings,
} from "@/lib/agenda";

function localSettings(): AgendaSettings {
  try {
    const raw = window.localStorage.getItem(AGENDA_STORAGE_KEY);
    return raw ? sanitizeAgenda(JSON.parse(raw)) : DEFAULT_AGENDA;
  } catch {
    return DEFAULT_AGENDA;
  }
}

export async function fetchAgenda(
  date = ""
): Promise<{ settings: AgendaSettings; times: string[] }> {
  try {
    const res = await fetch(
      `/api/platform/appointments${date ? `?date=${encodeURIComponent(date)}` : ""}`,
      { cache: "no-store" }
    );
    if (!res.ok) throw new Error("agenda");
    const data = (await res.json()) as {
      times?: string[];
      settings?: unknown;
      persisted?: boolean;
    };
    return {
      settings: data.persisted ? sanitizeAgenda(data.settings) : localSettings(),
      times: Array.isArray(data.times) ? data.times : [],
    };
  } catch {
    return { settings: localSettings(), times: [] };
  }
}

export async function saveAgenda(settings: AgendaSettings): Promise<boolean> {
  try {
    const res = await fetch("/api/platform/appointments", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings }),
    });
    const data = (await res.json()) as { ok?: boolean; skipped?: boolean };
    if (data.skipped) {
      window.localStorage.setItem(AGENDA_STORAGE_KEY, JSON.stringify(settings));
      return true;
    }
    return Boolean(data.ok);
  } catch {
    return false;
  }
}
