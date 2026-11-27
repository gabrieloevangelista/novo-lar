"use client";

import React, { useState } from "react";
import { ArrowLeft, ShieldCheck } from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import { DOWN_PAYMENT_LABELS } from "@/lib/seedData";
import { formatCurrencyBRL } from "@/lib/integrations";
import type { DownPaymentMethod } from "@/types/platform";

const MIN_DOWN_PAYMENT = 50000;
const PRESET_AMOUNTS = [
  { value: 50000, label: "R$ 50 mil" },
  { value: 80000, label: "R$ 80 mil" },
  { value: 100000, label: "R$ 100 mil" },
  { value: 150000, label: "R$ 150 mil" },
  { value: 200000, label: "R$ 200 mil" },
];

export function Step05DownPayment() {
  const { activeJourney, updateActiveJourney, goToStep } = usePlatform();
  const [error, setError] = useState<string | null>(null);

  const dp = activeJourney.downPayment;

  const setAmount = (amount: number | null) => {
    setError(null);
    updateActiveJourney(
      (prev) => ({
        ...prev,
        downPayment: {
          ...prev.downPayment,
          approximateAmount: amount,
        },
      }),
      amount ? `Definiu valor de entrada: ${formatCurrencyBRL(amount)}` : undefined
    );
  };

  const handleContinue = () => {
    if (!dp.method) {
      setError("Selecione uma opção de organização do pagamento inicial.");
      return;
    }
    if (dp.approximateAmount === null || dp.approximateAmount < MIN_DOWN_PAYMENT) {
      setError("O valor mínimo de entrada é de R$ 50.000. Selecione uma das opções ou informe um valor a partir de R$ 50 mil.");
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
          Esta etapa é exclusivamente informativa para auxiliar no planejamento de viabilização da obra.
        </p>
      </div>

      {/* Modalidade do pagamento inicial */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {(Object.keys(DOWN_PAYMENT_LABELS) as DownPaymentMethod[]).map((method) => {
          const selected = dp.method === method;
          return (
            <button
              key={method}
              type="button"
              onClick={() => {
                setError(null);
                updateActiveJourney(
                  (prev) => ({
                    ...prev,
                    downPayment: { ...prev.downPayment, method },
                  }),
                  `Selecionou forma de entrada: ${DOWN_PAYMENT_LABELS[method]}`
                );
              }}
              aria-pressed={selected}
              className={`min-h-[52px] rounded-lg border px-4 py-3 text-left text-sm font-semibold transition-colors ${
                selected
                  ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]"
                  : "border-[var(--border-subtle)] bg-white text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
              }`}
            >
              {DOWN_PAYMENT_LABELS[method]}
            </button>
          );
        })}
      </div>

      {/* Valor de entrada (mínimo R$ 50 mil + botões rápidos) */}
      <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5">
        <div>
          <p className="text-sm font-bold text-[var(--ink-primary)]">
            Valor disponível para entrada <span className="text-red-700">*</span>
          </p>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            Valor mínimo de entrada: <strong>R$ 50 mil</strong>. Selecione um valor rápido ou informe outro valor acima do mínimo.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {PRESET_AMOUNTS.map((preset) => {
            const isSelected = dp.approximateAmount === preset.value;
            return (
              <button
                key={preset.value}
                type="button"
                onClick={() => setAmount(preset.value)}
                aria-pressed={isSelected}
                className={`min-h-[44px] rounded-lg border px-5 py-2.5 text-sm font-bold transition-colors ${
                  isSelected
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                    : "border-[var(--border-strong)] bg-white text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="max-w-xs pt-1">
          <label
            htmlFor="downpayment-amount"
            className="mb-1.5 block text-xs font-semibold text-[var(--ink-primary)]"
          >
            Ou digite outro valor (mínimo R$ 50.000)
          </label>
          <input
            id="downpayment-amount"
            type="number"
            min={MIN_DOWN_PAYMENT}
            step={5000}
            value={dp.approximateAmount ?? ""}
            onChange={(e) =>
              setAmount(e.target.value ? Number(e.target.value) : null)
            }
            placeholder="50000"
            className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--ink-primary)]"
          />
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
