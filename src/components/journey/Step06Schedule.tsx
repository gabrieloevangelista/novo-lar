"use client";

import React, { useState } from "react";
import { ArrowLeft, CalendarBlank, Clock, Info } from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import { isPastIsoDate, todayInSaoPaulo } from "@/lib/dates";

const DURATION_OPTIONS: Array<{
  id: "6_meses" | "12_meses" | "18_meses" | "24_meses";
  label: string;
  intensity: string;
  detail: string;
}> = [
  {
    id: "6_meses",
    label: "Até 6 meses",
    intensity: "Investimento mais alto",
    detail: "Ritmo acelerado, maior equipe e desembolso concentrado.",
  },
  {
    id: "12_meses",
    label: "Até 12 meses",
    intensity: "Investimento alto / ágil",
    detail: "Cronograma objetivo com boa velocidade de entrega.",
  },
  {
    id: "18_meses",
    label: "Até 18 meses",
    intensity: "Investimento equilibrado",
    detail: "Ritmo planejado com fluxo de caixa mais distribuído.",
  },
  {
    id: "24_meses",
    label: "Até 24 meses",
    intensity: "Fluxo mais gradual",
    detail: "Menor pressão mensal de desembolso ao longo da obra.",
  },
];

export function Step06Schedule() {
  const { activeJourney, updateActiveJourney, goToStep } = usePlatform();
  const [error, setError] = useState<string | null>(null);

  const plan = activeJourney.schedulePlan;
  const searchingLand = activeJourney.land.ownershipStatus !== "JA_POSSUI";

  const minStartDate = todayInSaoPaulo();

  const handleContinue = () => {
    if (!plan.desiredStartDate) {
      setError("Selecione a data desejada (ou estimada) para iniciar a construção.");
      return;
    }
    if (isPastIsoDate(plan.desiredStartDate)) {
      setError("Escolha uma data a partir de hoje.");
      return;
    }
    if (!plan.constructionDuration) {
      setError("Selecione em quanto tempo deseja construir (6, 12, 18 ou 24 meses).");
      return;
    }
    const chosenLabel =
      DURATION_OPTIONS.find((d) => d.id === plan.constructionDuration)?.label ||
      plan.constructionDuration;
    updateActiveJourney(
      (prev) => ({
        ...prev,
        schedulePlan: {
          ...prev.schedulePlan,
          isEstimated: searchingLand,
        },
      }),
      `Definiu início em ${plan.desiredStartDate} com prazo de obra: ${chosenLabel}`
    );
    goToStep(7);
  };

  return (
    <section aria-labelledby="step-06-heading" className="space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <span className="text-xs font-medium text-[var(--ink-muted)]">
          Etapa 06 de 12
        </span>
        <h1
          id="step-06-heading"
          className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl"
        >
          Quando pretende começar e em quanto tempo quer construir?
        </h1>
        <p className="mt-2 max-w-[64ch] text-sm text-[var(--ink-secondary)]">
          Escolha a data prevista de início e o prazo desejado para execução da obra.
        </p>
      </div>

      {searchingLand && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <Info size={18} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            Como você ainda está em busca de terreno, esta data será registrada como{" "}
            <strong>previsão estimada</strong> de compra e início da construção.
          </span>
        </div>
      )}

      {/* Prazo de execução da construção */}
      <div className="space-y-3">
        <div>
          <p className="flex items-center gap-1.5 text-sm font-semibold text-[var(--ink-primary)]">
            <Clock size={16} aria-hidden="true" />
            <span>
              Em quanto tempo você quer construir? <span className="text-red-700">*</span>
            </span>
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Importante: <strong>quanto mais rápido o prazo de obra, mais alto é o investimento</strong>{" "}
            devido ao ritmo acelerado de equipe, logística e compras.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {DURATION_OPTIONS.map((opt) => {
            const selected = plan.constructionDuration === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setError(null);
                  updateActiveJourney((prev) => ({
                    ...prev,
                    schedulePlan: {
                      ...prev.schedulePlan,
                      constructionDuration: opt.id,
                    },
                  }));
                }}
                aria-pressed={selected}
                className={`rounded-lg border p-4 text-left transition-colors ${
                  selected
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent-primary)]"
                    : "border-[var(--border-strong)] bg-white hover:border-[var(--accent-primary)]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[var(--ink-primary)]">
                    {opt.label}
                  </span>
                  <span className="rounded bg-[var(--surface-subtle)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ink-secondary)]">
                    {opt.intensity}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[var(--ink-muted)]">{opt.detail}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Data de início e flexibilidade */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="min-w-0">
          <label
            htmlFor="start-date"
            className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-[var(--ink-primary)]"
          >
            <CalendarBlank size={16} aria-hidden="true" />
            <span>
              {searchingLand
                ? "Data estimada para início *"
                : "Data desejada para início *"}
            </span>
          </label>
          <input
            id="start-date"
            type="date"
            min={minStartDate}
            value={plan.desiredStartDate}
            onChange={(e) => {
              if (isPastIsoDate(e.target.value)) {
                setError("Escolha uma data a partir de hoje.");
                return;
              }
              setError(null);
              updateActiveJourney((prev) => ({
                ...prev,
                schedulePlan: {
                  ...prev.schedulePlan,
                  desiredStartDate: e.target.value,
                  isEstimated: searchingLand,
                },
              }));
            }}
            className="block h-12 w-full max-w-full min-w-0 appearance-none rounded-lg border border-[var(--border-strong)] bg-white px-4 text-left text-sm text-[var(--ink-primary)] [&::-webkit-date-and-time-value]:text-left [&::-webkit-date-and-time-value]:leading-[3rem]"
          />
        </div>

        <div className="space-y-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4">
          <label className="flex items-center gap-3 text-sm font-medium text-[var(--ink-primary)]">
            <input
              type="checkbox"
              checked={plan.acceptsAnticipation}
              onChange={(e) =>
                updateActiveJourney((prev) => ({
                  ...prev,
                  schedulePlan: {
                    ...prev.schedulePlan,
                    acceptsAnticipation: e.target.checked,
                  },
                }))
              }
              className="h-4 w-4 rounded accent-[var(--accent-primary)]"
            />
            Aceita antecipação do início?
          </label>

          <label className="flex items-center gap-3 text-sm font-medium text-[var(--ink-primary)]">
            <input
              type="checkbox"
              checked={plan.hasFlexibility}
              onChange={(e) =>
                updateActiveJourney((prev) => ({
                  ...prev,
                  schedulePlan: {
                    ...prev.schedulePlan,
                    hasFlexibility: e.target.checked,
                  },
                }))
              }
              className="h-4 w-4 rounded accent-[var(--accent-primary)]"
            />
            Possui flexibilidade de calendário?
          </label>
        </div>
      </div>

      <div>
        <label
          htmlFor="schedule-notes"
          className="mb-1.5 block text-sm font-semibold text-[var(--ink-primary)]"
        >
          Observações adicionais
        </label>
        <textarea
          id="schedule-notes"
          rows={3}
          value={plan.notes}
          onChange={(e) =>
            updateActiveJourney((prev) => ({
              ...prev,
              schedulePlan: { ...prev.schedulePlan, notes: e.target.value },
            }))
          }
          placeholder="Ex: Aguardando liberação de financiamento, aprovação na prefeitura ou venda de imóvel..."
          className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-4 py-3 text-sm"
        />
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[var(--border-subtle)] pt-5 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={() => goToStep(5)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-white px-5 py-2.5 text-sm font-semibold"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Voltar
        </button>
        <button
          type="button"
          onClick={handleContinue}
          className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-[var(--accent-primary)] px-7 py-3 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
        >
          Continuar
        </button>
      </div>
    </section>
  );
}
