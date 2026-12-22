"use client";

import { Select } from "@/components/ui/CustomSelect";
import React, { useEffect, useMemo, useState } from "react";
import { CaretLeft, CaretRight, Plus, X } from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import { DEFAULT_AGENDA, slotsForDate, type AgendaSettings } from "@/lib/agenda";
import { fetchAgenda, saveAgenda } from "@/lib/agendaClient";
import { todayInSaoPaulo } from "@/lib/dates";
import { formatDateBR } from "@/lib/integrations";
import type { AppointmentRecord, AppointmentType } from "@/types/platform";

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const TYPE_LABELS: Record<AppointmentType, string> = {
  reuniao_online: "Reunião online",
  visita_tecnica: "Visita técnica",
  visita_empreendimento: "Visita a empreendimento",
};

const STATUS_LABELS: Record<AppointmentRecord["status"], string> = {
  aguardando_confirmacao: "Aguardando confirmação",
  confirmado: "Confirmado",
  realizado: "Realizado",
  cancelado: "Cancelado",
};

export function AdminAgendaTab() {
  const { journeys, updateJourneyById } = usePlatform();
  const today = todayInSaoPaulo();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(today);
  const [settings, setSettings] = useState<AgendaSettings>(DEFAULT_AGENDA);
  const [loaded, setLoaded] = useState(false);
  const [newSlot, setNewSlot] = useState("");
  const [newBlocked, setNewBlocked] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  // Bloqueio de vários dias, como em calendário de hospedagem: primeiro dia, depois o último
  const [blocking, setBlocking] = useState(false);
  const [rangeStart, setRangeStart] = useState("");
  const [rangeEnd, setRangeEnd] = useState("");
  const [hover, setHover] = useState("");

  useEffect(() => {
    fetchAgenda().then((data) => {
      setSettings(data.settings);
      setLoaded(true);
    });
  }, []);

  const byDate = useMemo(() => {
    const map = new Map<
      string,
      Array<{ appt: AppointmentRecord; journeyId: string; name: string; phone: string }>
    >();
    for (const j of journeys) {
      for (const appt of j.appointments) {
        const list = map.get(appt.desiredDate) ?? [];
        list.push({
          appt,
          journeyId: j.id,
          name: j.client.fullName || "Sem nome",
          phone: j.client.whatsapp,
        });
        map.set(appt.desiredDate, list);
      }
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.appt.desiredTime.localeCompare(b.appt.desiredTime));
    }
    return map;
  }, [journeys]);

  const [year, monthNumber] = month.split("-").map(Number);
  const firstWeekday = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const monthLabel = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, monthNumber - 1, 1)));

  const shiftMonth = (delta: number) => {
    const d = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
    const next = d.toISOString().slice(0, 7);
    setMonth(next);
    if (!blocking) setSelected(`${next}-01`);
  };

  const dayList = byDate.get(selected) ?? [];
  const activeTimes = dayList.filter((i) => i.appt.status !== "cancelado").map((i) => i.appt.desiredTime);
  const freeSlots = slotsForDate(settings, selected).filter((s) => !activeTimes.includes(s));
  const conflicts = new Set(activeTimes.filter((t, i) => activeTimes.indexOf(t) !== i));

  const setStatusOf = (journeyId: string, apptId: string, next: AppointmentRecord["status"]) => {
    updateJourneyById(
      journeyId,
      (prev) => ({
        ...prev,
        appointments: prev.appointments.map((a) => (a.id === apptId ? { ...a, status: next } : a)),
      }),
      `Agendamento atualizado para ${STATUS_LABELS[next]}`
    );
  };

  const edge = rangeEnd || hover || rangeStart;
  const [from, to] = rangeStart <= edge ? [rangeStart, edge] : [edge, rangeStart];
  const range: string[] = [];
  if (rangeStart) {
    for (let d = new Date(`${from}T12:00:00Z`); range.length < 366; d.setUTCDate(d.getUTCDate() + 1)) {
      const iso = d.toISOString().slice(0, 10);
      if (iso > to) break;
      range.push(iso);
    }
  }
  const rangeBookings = range.reduce(
    (total, d) => total + (byDate.get(d) ?? []).filter((x) => x.appt.status !== "cancelado").length,
    0
  );

  const resetRange = () => {
    setRangeStart("");
    setRangeEnd("");
    setHover("");
  };

  const pickDay = (date: string, shift: boolean) => {
    // Shift + clique seleciona do dia anterior até este, como numa planilha
    if (shift) {
      setRangeStart((blocking && rangeStart) || selected);
      setRangeEnd(date);
      setBlocking(true);
      return;
    }
    if (!blocking) return setSelected(date);
    if (!rangeStart || rangeEnd) {
      setRangeStart(date);
      setRangeEnd("");
    } else {
      setRangeEnd(date);
    }
  };

  const persist = async (next: AgendaSettings) => {
    setSettings(next);
    setStatus("Salvando...");
    const ok = await saveAgenda(next);
    setStatus(ok ? "Agenda salva." : "Não foi possível salvar. Entre novamente e tente de novo.");
  };

  const applyRange = (block: boolean) => {
    const blockedDates = block
      ? [...new Set([...settings.blockedDates, ...range.filter((d) => d >= today)])].sort()
      : settings.blockedDates.filter((d) => !range.includes(d));
    persist({ ...settings, blockedDates });
    resetRange();
  };

  const card = "rounded-xl border border-[var(--border-subtle)] bg-white p-4 sm:p-5";
  const smallButton =
    "inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-semibold disabled:opacity-50";

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section aria-label="Calendário do mês" className={card}>
          <div className="flex items-center justify-between gap-3">
            <button type="button" onClick={() => shiftMonth(-1)} className={smallButton} aria-label="Mês anterior">
              <CaretLeft size={14} aria-hidden="true" />
            </button>
            <h2 className="text-sm font-bold text-[var(--ink-primary)] first-letter:uppercase">{monthLabel}</h2>
            <button type="button" onClick={() => shiftMonth(1)} className={smallButton} aria-label="Próximo mês">
              <CaretRight size={14} aria-hidden="true" />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={blocking}
              disabled={!loaded}
              onClick={() => {
                setBlocking((v) => !v);
                resetRange();
              }}
              className={`${smallButton} ${blocking ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white" : "bg-white"}`}
            >
              {blocking ? "Concluir seleção" : "Bloquear vários dias"}
            </button>
            {blocking && (
              <p role="status" className="text-xs text-[var(--ink-secondary)]">
                {!rangeStart
                  ? "Clique no primeiro dia. Com Shift, o último seleciona o período."
                  : !rangeEnd
                    ? "Agora clique no último dia."
                    : `${formatDateBR(from)} a ${formatDateBR(to)}: ${range.length} dia(s)`}
              </p>
            )}
          </div>
          {blocking && rangeEnd && (
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => applyRange(true)} className={`${smallButton} border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white`}>
                Bloquear período
              </button>
              <button type="button" onClick={() => applyRange(false)} className={`${smallButton} bg-white`}>
                Liberar período
              </button>
              {rangeBookings > 0 && (
                <p className="w-full text-xs font-semibold text-red-700">
                  Há {rangeBookings} reunião(ões) marcada(s) no período. Bloquear não as cancela.
                </p>
              )}
            </div>
          )}
          <div className="mt-4 grid select-none grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[var(--ink-muted)]">
            {WEEKDAYS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {Array.from({ length: firstWeekday }, (_, i) => (
              <span key={`blank-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const date = `${month}-${String(i + 1).padStart(2, "0")}`;
              const count = (byDate.get(date) ?? []).filter((x) => x.appt.status !== "cancelado").length;
              const closed = slotsForDate(settings, date).length === 0;
              const isSelected = blocking ? range.includes(date) : date === selected;
              return (
                <button
                  key={date}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${formatDateBR(date)}: ${count} agendamento(s)${closed ? ", sem atendimento" : ""}`}
                  onClick={(e) => pickDay(date, e.shiftKey)}
                  onMouseEnter={() => blocking && rangeStart && !rangeEnd && setHover(date)}
                  className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-lg border text-xs font-semibold ${
                    isSelected
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                      : closed
                        ? "border-transparent bg-[var(--surface-subtle)] text-[var(--ink-muted)] line-through"
                        : "border-[var(--border-subtle)] bg-white text-[var(--ink-primary)]"
                  }`}
                >
                  <span>{i + 1}</span>
                  {count > 0 && (
                    <span className="rounded-full bg-[var(--accent-soft)] px-1.5 text-[10px] font-bold text-[var(--accent-primary)] no-underline">
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <section aria-label="Agendamentos do dia" className={card}>
          <h2 className="text-sm font-bold text-[var(--ink-primary)]">{formatDateBR(selected)}</h2>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Horários livres: {freeSlots.length ? freeSlots.join(", ") : "nenhum"}
          </p>
          {conflicts.size > 0 && (
            <p role="alert" className="mt-2 text-xs font-semibold text-red-700">
              Há mais de um agendamento em {[...conflicts].join(", ")}. Cancele um deles.
            </p>
          )}
          {dayList.length === 0 ? (
            <p className="mt-4 text-xs text-[var(--ink-secondary)]">Nenhum agendamento neste dia.</p>
          ) : (
            <ul className="mt-3 divide-y divide-[var(--border-subtle)]">
              {dayList.map(({ appt, journeyId, name, phone }) => (
                <li key={`${journeyId}-${appt.id}`} className="space-y-1.5 py-3 text-xs">
                  <p className="font-bold text-[var(--ink-primary)]">
                    <span className="font-mono">{appt.desiredTime}</span> {name}
                  </p>
                  <p className="text-[var(--ink-secondary)]">
                    {TYPE_LABELS[appt.appointmentType] ?? appt.appointmentType}
                    {phone ? ` • ${phone}` : ""}
                    {appt.notes ? ` • ${appt.notes}` : ""}
                  </p>
                  <Select
                    aria-label={`Situação do agendamento de ${name}`}
                    value={appt.status}
                    onChange={(e) =>
                      setStatusOf(journeyId, appt.id, e.target.value as AppointmentRecord["status"])
                    }
                    className="rounded-lg border border-[var(--border-strong)] bg-white px-2.5 py-1.5 text-xs"
                  >
                    {Object.entries(STATUS_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section aria-label="Disponibilidade" className={`${card} space-y-5`}>
        <div>
          <h2 className="text-sm font-bold text-[var(--ink-primary)]">Disponibilidade para atendimento</h2>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Horários de Brasília. O lead só consegue marcar o que estiver liberado aqui e ainda livre.
          </p>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold">Dias da semana com atendimento</p>
          <div className="flex flex-wrap gap-2">
            {WEEKDAYS.map((label, day) => {
              const on = settings.weekdays.includes(day);
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={on}
                  disabled={!loaded}
                  onClick={() =>
                    persist({
                      ...settings,
                      weekdays: on
                        ? settings.weekdays.filter((d) => d !== day)
                        : [...settings.weekdays, day].sort(),
                    })
                  }
                  className={`${smallButton} ${on ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white" : "bg-white"}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold">Horários oferecidos</p>
          <div className="flex flex-wrap gap-2">
            {settings.slots.map((slot) => (
              <button
                key={slot}
                type="button"
                disabled={!loaded}
                onClick={() => persist({ ...settings, slots: settings.slots.filter((s) => s !== slot) })}
                className={`${smallButton} font-mono`}
                aria-label={`Remover horário ${slot}`}
              >
                {slot}
                <X size={12} aria-hidden="true" />
              </button>
            ))}
            <input
              type="time"
              aria-label="Novo horário"
              value={newSlot}
              onChange={(e) => setNewSlot(e.target.value)}
              className="min-h-[40px] rounded-lg border border-[var(--border-strong)] px-2 text-xs"
            />
            <button
              type="button"
              disabled={!loaded || !newSlot}
              onClick={() => {
                persist({ ...settings, slots: [...new Set([...settings.slots, newSlot])].sort() });
                setNewSlot("");
              }}
              className={smallButton}
            >
              <Plus size={12} aria-hidden="true" />
              Adicionar horário
            </button>
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold">Datas sem atendimento</p>
          <div className="flex flex-wrap gap-2">
            {settings.blockedDates.map((date) => (
              <button
                key={date}
                type="button"
                onClick={() =>
                  persist({ ...settings, blockedDates: settings.blockedDates.filter((d) => d !== date) })
                }
                className={`${smallButton} font-mono`}
                aria-label={`Liberar ${formatDateBR(date)}`}
              >
                {formatDateBR(date)}
                <X size={12} aria-hidden="true" />
              </button>
            ))}
            <input
              type="date"
              aria-label="Data para bloquear"
              min={today}
              value={newBlocked}
              onChange={(e) => setNewBlocked(e.target.value)}
              className="min-h-[40px] rounded-lg border border-[var(--border-strong)] px-2 text-xs"
            />
            <button
              type="button"
              disabled={!loaded || !newBlocked}
              onClick={() => {
                persist({
                  ...settings,
                  blockedDates: [...new Set([...settings.blockedDates, newBlocked])].sort(),
                });
                setNewBlocked("");
              }}
              className={smallButton}
            >
              <Plus size={12} aria-hidden="true" />
              Bloquear data
            </button>
          </div>
        </div>

        <div className="max-w-sm">
          <label htmlFor="finance-specialist" className="mb-2 block text-xs font-semibold">
            Quem atende a orientação financeira
          </label>
          <input
            id="finance-specialist"
            type="text"
            maxLength={80}
            disabled={!loaded}
            value={settings.financeSpecialist}
            onChange={(e) => setSettings({ ...settings, financeSpecialist: e.target.value })}
            onBlur={() => persist(settings)}
            placeholder="Nome do especialista"
            className="min-h-[40px] w-full rounded-lg border border-[var(--border-strong)] px-3 text-xs"
          />
        </div>

        {status && (
          <p role="status" className="text-xs font-semibold text-[var(--ink-secondary)]">
            {status}
          </p>
        )}
      </section>
    </div>
  );
}
