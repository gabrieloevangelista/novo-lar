"use client";

import { journeyParams, track } from "@/lib/analytics";
import React, { useEffect, useState } from "react";
import { CheckCircle } from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import { DEFAULT_AGENDA, slotsForDate } from "@/lib/agenda";
import { fetchAgenda } from "@/lib/agendaClient";
import { isPastIsoDate, todayInSaoPaulo } from "@/lib/dates";
import { formatDateBR } from "@/lib/integrations";

/** Marca a reunião como agendamento comum, identificado por esta observação. */
export const FINANCE_MEETING_NOTE = "Orientação financeira";

/** Agendamento da conversa com o especialista financeiro, usando a mesma agenda da Etapa 08. */
export function FinancialGuidanceBooking({ onRequested }: { onRequested: () => void }) {
  const { activeJourney, journeys, updateActiveJourney } = usePlatform();
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [agenda, setAgenda] = useState(DEFAULT_AGENDA);
  const [remoteBooked, setRemoteBooked] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchAgenda(date).then((data) => {
      if (!active) return;
      setAgenda(data.settings);
      setRemoteBooked(data.times);
    });
    return () => {
      active = false;
    };
  }, [date]);

  const meeting = activeJourney.appointments.find(
    (a) => a.status !== "cancelado" && a.notes.startsWith(FINANCE_MEETING_NOTE)
  );
  const specialist = agenda.financeSpecialist || "especialista financeiro";

  const booked = new Set(remoteBooked);
  journeys.forEach((j) =>
    j.appointments.forEach((a) => {
      if (a.desiredDate === date && a.status !== "cancelado") booked.add(a.desiredTime);
    })
  );
  const slots = date ? slotsForDate(agenda, date) : [];

  const confirm = async () => {
    if (!date || !time) return setError("Escolha a data e o horário.");
    setSaving(true);
    const fresh = await fetchAgenda(date);
    setSaving(false);
    setAgenda(fresh.settings);
    setRemoteBooked(fresh.times);
    if (!slotsForDate(fresh.settings, date).includes(time) || booked.has(time) || fresh.times.includes(time)) {
      setTime("");
      return setError("Este horário não está mais disponível. Escolha outro.");
    }
    setError(null);
    updateActiveJourney(
      (prev) => ({
        ...prev,
        appointments: [
          ...prev.appointments,
          {
            id: `apt-${Date.now()}`,
            appointmentType: "reuniao_online",
            desiredDate: date,
            desiredTime: time,
            notes: `${FINANCE_MEETING_NOTE} com ${specialist}`,
            status: "aguardando_confirmacao",
            createdAt: new Date().toISOString(),
          },
        ],
      }),
      `Agendou orientação financeira para ${date} às ${time}`
    );
    track("agendamento_marcado", { ...journeyParams(activeJourney), tipo_agendamento: "orientacao_financeira" });
    onRequested();
  };

  const cancel = () => {
    setTime("");
    updateActiveJourney((prev) => ({
      ...prev,
      appointments: prev.appointments.map((a) =>
        a.id === meeting?.id ? { ...a, status: "cancelado" as const } : a
      ),
    }));
  };

  if (meeting) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-white p-4">
        <p className="flex items-center gap-2 text-sm text-[var(--ink-primary)]">
          <CheckCircle size={18} weight="fill" className="shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
          <span>
            <strong>
              {formatDateBR(meeting.desiredDate)} às {meeting.desiredTime}
            </strong>
            {" · "}aguardando confirmação
          </span>
        </p>
        <button type="button" onClick={cancel} className="min-h-[44px] text-xs font-semibold underline underline-offset-4">
          Trocar horário
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5">
      <h2 className="text-sm font-bold text-[var(--ink-primary)]">
        Agende uma conversa com {agenda.financeSpecialist || "o especialista financeiro"}
      </h2>

      <div className="max-w-xs">
        <label htmlFor="fin-meeting-date" className="mb-1.5 block text-xs font-semibold">
          Data
        </label>
        <input
          id="fin-meeting-date"
          type="date"
          min={todayInSaoPaulo()}
          value={date}
          onChange={(e) => {
            setTime("");
            if (e.target.value && isPastIsoDate(e.target.value)) {
              return setError("Escolha uma data a partir de hoje.");
            }
            setError(null);
            setDate(e.target.value);
          }}
          className="input-date"
        />
      </div>

      {date && (
        <div>
          <span className="mb-1.5 block text-xs font-semibold">Horário (Brasília)</span>
          <div className="flex flex-wrap gap-2">
            {slots.map((slot) => (
              <button
                key={slot}
                type="button"
                disabled={booked.has(slot)}
                aria-pressed={time === slot}
                onClick={() => setTime(slot)}
                className={`min-h-[44px] rounded-lg border px-3.5 font-mono text-xs font-semibold disabled:line-through disabled:opacity-40 ${
                  time === slot
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                    : "border-[var(--border-strong)] bg-white text-[var(--ink-primary)]"
                }`}
              >
                {slot}
              </button>
            ))}
          </div>
          {slots.length === 0 && (
            <p role="status" className="text-xs text-[var(--ink-secondary)]">
              Sem atendimento nesta data. Escolha outro dia.
            </p>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          onClick={confirm}
          disabled={saving || !time}
          className="inline-flex min-h-[44px] items-center rounded-lg bg-[var(--ink-primary)] px-5 text-xs font-semibold text-white disabled:opacity-50"
        >
          Agendar reunião
        </button>
        <button type="button" onClick={onRequested} className="min-h-[44px] text-xs font-semibold underline underline-offset-4">
          {activeJourney.financial.consultantIndicationRequestedAt
            ? "Contato solicitado"
            : "Prefiro que me chamem depois"}
        </button>
      </div>
    </div>
  );
}
