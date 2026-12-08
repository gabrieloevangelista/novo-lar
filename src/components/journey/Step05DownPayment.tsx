"use client";

import React, { useState } from "react";
import { ArrowLeft, Bank, CreditCard, ShieldCheck } from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import { DOWN_PAYMENT_LABELS } from "@/lib/seedData";
import { formatCurrencyBRL } from "@/lib/integrations";
import type { DownPaymentMethod } from "@/types/platform";

const PRESET_PERCENTAGES = [10, 20, 30, 40, 50];

function PixIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M7.64 4.22a3.3 3.3 0 0 1 4.67 0l3.09 3.09a1.4 1.4 0 0 1 0 1.98l-3.09 3.09a3.3 3.3 0 0 1-4.67 0L4.55 9.29a1.4 1.4 0 0 1 0-1.98l3.09-3.09Z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M11.69 11.62a3.3 3.3 0 0 1 4.67 0l3.09 3.09a1.4 1.4 0 0 1 0 1.98l-3.09 3.09a3.3 3.3 0 0 1-4.67 0l-3.09-3.09a1.4 1.4 0 0 1 0-1.98l3.09-3.09Z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );
}

const PAYMENT_METHODS: Array<{
  id: DownPaymentMethod;
  label: string;
  description: string;
  icon: React.ReactNode;
}> = [
  {
    id: "pix",
    label: DOWN_PAYMENT_LABELS.pix,
    description: "Transferência instantânea",
    icon: <PixIcon />,
  },
  {
    id: "transferencia",
    label: DOWN_PAYMENT_LABELS.transferencia,
    description: "TED ou transferência direta",
    icon: <Bank size={20} weight="duotone" aria-hidden="true" />,
  },
  {
    id: "cartao_credito",
    label: DOWN_PAYMENT_LABELS.cartao_credito,
    description: "Parcelamento no cartão",
    icon: <CreditCard size={20} weight="duotone" aria-hidden="true" />,
  },
];

export function Step05DownPayment() {
  const { activeJourney, updateActiveJourney, goToStep } = usePlatform();
  const [error, setError] = useState<string | null>(null);

  const dp = activeJourney.downPayment;
  const referenceCapital = activeJourney.financial.approximateAmount;
  const currentPct = dp.percentage ?? null;

  const setPercentage = (pct: number | null) => {
    setError(null);
    const clamped =
      pct === null ? null : Math.max(1, Math.min(100, Math.round(pct)));
    const estimatedAmount =
      clamped && referenceCapital ? Math.round((referenceCapital * clamped) / 100) : null;

    updateActiveJourney(
      (prev) => ({
        ...prev,
        downPayment: {
          ...prev.downPayment,
          percentage: clamped,
          approximateAmount: estimatedAmount,
        },
      }),
      clamped ? `Definiu entrada de ${clamped}%` : undefined
    );
  };

  const handleContinue = () => {
    if (!dp.method) {
      setError("Selecione uma forma de pagamento inicial (Pix, Transferência ou Cartão).");
      return;
    }
    if (!currentPct || currentPct < 1 || currentPct > 100) {
      setError("Selecione ou informe o percentual de entrada (entre 1% e 100%).");
      return;
    }
    setError(null);
    goToStep(6);
  };

  return (
    <section aria-labelledby="step-05-heading" className="space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <span className="text-xs font-medium text-[var(--ink-muted)]">
          Etapa 05 de 13
        </span>
        <h1
          id="step-05-heading"
          className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl"
        >
          Como pretende organizar o pagamento inicial?
        </h1>
        <p className="mt-2 max-w-[62ch] text-sm text-[var(--ink-secondary)]">
          Esta etapa é exclusivamente informativa para auxiliar no planejamento de viabilização da
          obra.
        </p>
      </div>

      {/* Modalidade do pagamento inicial (somente Pix, Transferência e Cartão de crédito) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {PAYMENT_METHODS.map((option) => {
          const selected = dp.method === option.id;
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => {
                setError(null);
                updateActiveJourney(
                  (prev) => ({
                    ...prev,
                    downPayment: { ...prev.downPayment, method: option.id },
                  }),
                  `Selecionou forma de entrada: ${option.label}`
                );
              }}
              aria-pressed={selected}
              className={`flex items-start gap-3 rounded-xl border-2 p-4 text-left transition-all ${
                selected
                  ? "border-[#182932] bg-[#e6f7f8]/70 text-[#182932]"
                  : "border-[var(--border-subtle)] bg-white text-[var(--ink-primary)] hover:border-[#182932]/50"
              }`}
            >
              <span
                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                  selected
                    ? "bg-[#182932] text-[#5cd5d9]"
                    : "bg-[var(--surface-canvas)] text-[#182932]"
                }`}
              >
                {option.icon}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold leading-snug">
                  {option.label}
                </span>
                <span className="mt-0.5 block text-[11px] text-[var(--ink-muted)]">
                  {option.description}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Entrada em % */}
      <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5">
        <div>
          <p className="text-sm font-bold text-[var(--ink-primary)]">
            Percentual disponível para entrada (%) <span className="text-red-700">*</span>
          </p>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            Escolha o percentual estimado do valor total da obra que pretende destinar à entrada.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {PRESET_PERCENTAGES.map((pct) => {
            const isSelected = currentPct === pct;
            return (
              <button
                key={pct}
                type="button"
                onClick={() => setPercentage(pct)}
                aria-pressed={isSelected}
                className={`min-h-[44px] rounded-lg border px-5 py-2.5 font-mono text-sm font-bold transition-colors ${
                  isSelected
                    ? "border-[#182932] bg-[#182932] text-white"
                    : "border-[var(--border-strong)] bg-white text-[var(--ink-primary)] hover:border-[#182932]"
                }`}
              >
                {pct}%
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-end gap-4 pt-1">
          <div className="w-48">
            <label
              htmlFor="downpayment-percentage"
              className="mb-1.5 block text-xs font-semibold text-[var(--ink-primary)]"
            >
              Ou informe outro percentual
            </label>
            <div className="relative">
              <input
                id="downpayment-percentage"
                type="number"
                min={1}
                max={100}
                step={1}
                value={currentPct ?? ""}
                onChange={(e) =>
                  setPercentage(e.target.value ? Number(e.target.value) : null)
                }
                placeholder="20"
                className="w-full rounded-lg border border-[var(--border-strong)] bg-white py-2.5 pr-9 pl-3.5 font-mono text-sm font-semibold text-[var(--ink-primary)]"
              />
              <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 font-mono text-sm font-bold text-[var(--ink-muted)]">
                %
              </span>
            </div>
          </div>

          {currentPct && referenceCapital ? (
            <div className="rounded-lg border border-[#d6e2e7] bg-white px-3.5 py-2 text-xs text-[var(--ink-secondary)]">
              Equivalente estimado:{" "}
              <strong className="font-mono text-[#182932]">
                {formatCurrencyBRL(Math.round((referenceCapital * currentPct) / 100))}
              </strong>
            </div>
          ) : null}
        </div>
      </div>

      <div className="flex items-start gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-white p-4 text-xs text-[var(--ink-secondary)]">
        <ShieldCheck
          size={18}
          weight="fill"
          className="mt-0.5 shrink-0 text-[var(--accent-primary)]"
          aria-hidden="true"
        />
        <span>
          Não realizamos cobranças nesta etapa nem solicitamos senhas, números de cartão ou dados
          bancários confidenciais.
        </span>
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[var(--border-subtle)] pt-5 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={() => goToStep(4)}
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
