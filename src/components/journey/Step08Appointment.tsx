"use client";

import { journeyParams, track } from "@/lib/analytics";
import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  CheckCircle,
  Clock,
  Trash,
} from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import { isPastIsoDate, todayInSaoPaulo } from "@/lib/dates";
import { buildGoogleCalendarUrl, formatDateBR } from "@/lib/integrations";
import type { AppointmentType } from "@/types/platform";
import { DEFAULT_AGENDA, slotsForDate } from "@/lib/agenda";
import { fetchAgenda } from "@/lib/agendaClient";

const APPOINTMENT_TYPES: Array<{ id: AppointmentType; label: string; desc: string }> = [
  {
    id: "reuniao_online",
    label: "Reunião online",
    desc: "Videochamada de alinhamento sobre viabilidade, orçamento e próximos passos.",
  },
  {
    id: "visita_tecnica",
    label: "Visita técnica",
    desc: "Avaliação presencial no seu terreno com nossa equipe técnica.",
  },
  {
    id: "visita_empreendimento",
    label: "Visita a empreendimento imobiliário",
    desc: "Acompanhamento para conhecer loteamentos e terrenos do catálogo.",
  },
];

export function Step08Appointment() {
  const { activeJourney, journeys, updateActiveJourney, goToStep } = usePlatform();
  const [type, setType] = useState<AppointmentType>("reuniao_online");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const minDate = todayInSaoPaulo();
  const [remoteBooked, setRemoteBooked] = useState<string[]>([]);
  const [agenda, setAgenda] = useState(DEFAULT_AGENDA);
  const [saving, setSaving] = useState(false);

  // Dias, horários e ocupação vêm do servidor (sem dados de outros clientes)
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

  const availableSlots = date ? slotsForDate(agenda, date) : agenda.slots;
  const activeAppointments = activeJourney.appointments.filter((a) => a.status !== "cancelado");

  const bookedTimesForDate = new Set<string>(remoteBooked);
  if (date) {
    journeys.forEach((j) => {
      j.appointments.forEach((a) => {
        if (a.desiredDate === date && a.status !== "cancelado") {
          bookedTimesForDate.add(a.desiredTime);
        }
      });
    });
  }

  const handleAddAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !time) {
      setError("Escolha a data e um horário disponível.");
      return;
    }
    if (isPastIsoDate(date)) {
      setError("Escolha uma data a partir de hoje.");
      return;
    }
    // Confere de novo no momento do envio, para não marcar em cima de outra reserva
    setSaving(true);
    const fresh = await fetchAgenda(date);
    setSaving(false);
    setAgenda(fresh.settings);
    setRemoteBooked(fresh.times);
    if (!slotsForDate(fresh.settings, date).includes(time)) {
      setTime("");
      setError("Este horário não está mais disponível. Escolha outro.");
      return;
    }
    if (bookedTimesForDate.has(time) || fresh.times.includes(time)) {
      setTime("");
      setError("Este horário já foi reservado. Escolha outro horário disponível.");
      return;
    }
    setError(null);
    updateActiveJourney(
      (prev) => ({
        ...prev,
        appointments: [
          ...prev.appointments,
          {
            id: `apt-${Date.now()}`,
            appointmentType: type,
            desiredDate: date,
            desiredTime: time,
            notes,
            status: "aguardando_confirmacao",
            createdAt: new Date().toISOString(),
          },
        ],
      }),
      `Solicitou agendamento (${type}) para ${date} às ${time}`
    );
    track("agendamento_marcado", { ...journeyParams(activeJourney), tipo_agendamento: type });
    setTime("");
    setNotes("");
  };

  const removeAppointment = (id: string) => {
    updateActiveJourney((prev) => ({
      ...prev,
      // Cancela em vez de apagar, para o horário voltar a ficar livre no banco
      appointments: prev.appointments.map((a) =>
        a.id === id ? { ...a, status: "cancelado" as const } : a
      ),
    }));
  };

  const handleContinue = () => {
    if (activeAppointments.length === 0) {
      setError("Registre pelo menos uma solicitação de agendamento para continuar.");
      return;
    }
    goToStep(9);
  };

  return (
    <section aria-labelledby="step-08-heading" className="space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <span className="text-xs font-medium text-[var(--ink-muted)]">
          Etapa 08 de 12
        </span>
        <h1
          id="step-08-heading"
          className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl"
        >
          Vamos conversar sobre sua construção?
        </h1>
        <p className="mt-2 max-w-[64ch] text-sm text-[var(--ink-secondary)]">
          Escolha o formato, a data e um horário disponível. A solicitação ficará registrada
          aguardando confirmação da equipe.
        </p>
      </div>

      <form onSubmit={handleAddAppointment} className="space-y-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {APPOINTMENT_TYPES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setType(item.id)}
              aria-pressed={type === item.id}
              className={`rounded-xl border p-3.5 text-left transition-colors ${
                type === item.id
                  ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent-primary)]"
                  : "border-[var(--border-subtle)] bg-white"
              }`}
            >
              <p className="text-xs font-bold text-[var(--ink-primary)]">{item.label}</p>
              <p className="mt-1 text-[11px] text-[var(--ink-secondary)]">{item.desc}</p>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="apt-date" className="mb-1.5 block text-xs font-semibold">
              Data desejada *
            </label>
            <input
              id="apt-date"
              type="date"
              min={minDate}
              value={date}
              onChange={(e) => {
                if (isPastIsoDate(e.target.value)) {
                  setError("Escolha uma data a partir de hoje.");
                  return;
                }
                setError(null);
                setDate(e.target.value);
                setTime("");
              }}
              className="input-date"
            />
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-semibold">
              Horários disponíveis (horário de Brasília) *
            </span>
            <div className="flex flex-wrap gap-2">
              {availableSlots.map((slot) => {
                const booked = bookedTimesForDate.has(slot);
                return (
                  <button
                    key={slot}
                    type="button"
                    disabled={booked || !date}
                    onClick={() => setTime(slot)}
                    className={`min-h-[40px] rounded-lg border px-3.5 py-2 font-mono text-xs font-semibold ${
                      time === slot
                        ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                        : booked
                          ? "border-slate-200 bg-slate-100 text-slate-400 line-through"
                          : "border-[var(--border-strong)] bg-white text-[var(--ink-primary)] hover:border-[var(--accent-primary)] disabled:opacity-50"
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
            {date && availableSlots.length === 0 && (
              <p role="status" className="mt-1 text-xs text-[var(--ink-secondary)]">
                Não há atendimento nesta data. Escolha outro dia.
              </p>
            )}
            {!date && (
              <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                Selecione uma data para liberar os horários.
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="apt-notes" className="mb-1.5 block text-xs font-semibold">
            Observações
          </label>
          <input
            id="apt-notes"
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Preferência de plataforma, dúvidas principais ou endereço do encontro..."
            className="w-full rounded-xl border border-[var(--border-strong)] bg-white px-4 py-2.5 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--ink-primary)] px-5 py-2.5 text-xs font-bold uppercase text-white hover:bg-black"
        >
          <Clock size={16} weight="bold" aria-hidden="true" />
          Solicitar este horário
        </button>
      </form>

      {/* Lista de agendamentos registrados */}
      {activeAppointments.length > 0 && (
        <div className="space-y-2.5">
          <h2 className="text-sm font-bold text-[var(--ink-primary)]">
            Agendamentos registrados
          </h2>
          {activeAppointments.map((apt) => {
            const label =
              APPOINTMENT_TYPES.find((t) => t.id === apt.appointmentType)?.label ||
              apt.appointmentType;
            const gcalUrl = buildGoogleCalendarUrl({
              title: `Novo Lar: ${label}`,
              date: apt.desiredDate,
              time: apt.desiredTime,
              details: apt.notes || "Agendamento da plataforma Novo Lar",
            });
            return (
              <div
                key={apt.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-white p-4 text-xs"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <CheckCircle size={15} weight="fill" className="text-[var(--accent-primary)]" aria-hidden="true" />
                    <span className="font-bold text-[var(--ink-primary)]">{label}</span>
                    <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                      Aguardando confirmação
                    </span>
                  </div>
                  <p className="text-[var(--ink-secondary)]">
                    {formatDateBR(apt.desiredDate)} às {apt.desiredTime}
                    {apt.notes ? ` • ${apt.notes}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={gcalUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-strong)] px-3 py-1.5 font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                  >
                    <CalendarPlus size={14} aria-hidden="true" />
                    Google Agenda
                  </a>
                  <button
                    type="button"
                    onClick={() => removeAppointment(apt.id)}
                    aria-label="Remover agendamento"
                    className="p-1.5 text-[var(--ink-muted)] hover:text-red-700"
                  >
                    <Trash size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[var(--border-subtle)] pt-5 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={() => goToStep(7)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-white px-5 py-2.5 text-sm font-semibold"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Voltar
        </button>
        <button
          type="button"
          onClick={handleContinue}
          className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-[var(--accent-primary)] px-7 py-3 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
        >
          Revisar informações
        </button>
      </div>
    </section>
  );
}
