"use client";

import React, { useState } from "react";
import { Buildings, CheckCircle, HouseLine } from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import { isValidCpfCnpj, maskCpfCnpjBR, maskPhoneBR } from "@/lib/integrations";

export function Step01ClientData() {
  const { activeJourney, updateActiveJourney, consolidateActiveJourney } = usePlatform();
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { fullName, email, whatsapp, document = "", constructionPurpose = "" } =
    activeJourney.client;

  const handleFieldChange = (
    field: "fullName" | "email" | "whatsapp" | "document",
    value: string
  ) => {
    const formatted =
      field === "whatsapp"
        ? maskPhoneBR(value)
        : field === "document"
          ? maskCpfCnpjBR(value)
          : value;
    updateActiveJourney((prev) => ({
      ...prev,
      client: {
        ...prev.client,
        [field]: formatted,
      },
    }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handlePurposeChange = (purpose: "morar" | "investir") => {
    updateActiveJourney((prev) => ({
      ...prev,
      client: {
        ...prev.client,
        constructionPurpose: purpose,
      },
    }));
    if (errors.constructionPurpose) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.constructionPurpose;
        return next;
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (fullName.trim().length < 3) {
      nextErrors.fullName = "Informe seu nome completo (mínimo 3 caracteres).";
    }
    if (!isValidCpfCnpj(document)) {
      nextErrors.document = "Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Informe um endereço de e-mail válido.";
    }
    if (whatsapp.replace(/\D/g, "").length < 10) {
      nextErrors.whatsapp = "Informe um telefone com WhatsApp válido (com DDD).";
    }
    if (!constructionPurpose) {
      nextErrors.constructionPurpose =
        "Selecione se pretende construir para morar ou para investir.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    // Lead que já entrou em contato antes retoma a jornada existente, sem duplicar
    consolidateActiveJourney();
    updateActiveJourney(
      (prev) => ({ ...prev, currentStep: Math.max(prev.currentStep, 2) }),
      `Concluiu identificação pessoal (Etapa 01 - objetivo: ${constructionPurpose})`
    );
  };

  const docDigits = document.replace(/\D/g, "").length;
  const docTypeLabel = docDigits > 11 ? "CNPJ" : "CPF";

  return (
    <section aria-labelledby="step-01-heading" className="space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <span className="text-xs font-medium text-[var(--ink-muted)]">
          Etapa 01 de 13
        </span>
        <h1
          id="step-01-heading"
          className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl"
        >
          Vamos começar a viabilizar seu Novo Lar?
        </h1>
        <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
          Para começar, queremos conhecer você e entender um pouco sobre sua construção.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="client-fullname"
              className="mb-1.5 block text-sm font-semibold text-[var(--ink-primary)]"
            >
              Nome completo ou Razão Social <span className="text-red-700">*</span>
            </label>
            <input
              id="client-fullname"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => handleFieldChange("fullName", e.target.value)}
              placeholder="Digite seu nome completo"
              aria-invalid={Boolean(errors.fullName)}
              className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-4 py-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            {errors.fullName && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-red-700">
                {errors.fullName}
              </p>
            )}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="client-document"
                className="block text-sm font-semibold text-[var(--ink-primary)]"
              >
                CPF ou CNPJ <span className="text-red-700">*</span>
              </label>
              {docDigits > 0 && (
                <span className="font-mono text-[11px] font-medium text-[var(--ink-muted)]">
                  Formato {docTypeLabel}
                </span>
              )}
            </div>
            <input
              id="client-document"
              type="text"
              inputMode="numeric"
              value={document}
              onChange={(e) => handleFieldChange("document", e.target.value)}
              placeholder="000.000.000-00 ou 00.000.000/0000-00"
              aria-invalid={Boolean(errors.document)}
              className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-4 py-3 font-mono text-sm text-[var(--ink-primary)] placeholder:font-sans placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            {errors.document && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-red-700">
                {errors.document}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="client-email"
              className="mb-1.5 block text-sm font-semibold text-[var(--ink-primary)]"
            >
              E-mail <span className="text-red-700">*</span>
            </label>
            <input
              id="client-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => handleFieldChange("email", e.target.value)}
              placeholder="voce@exemplo.com.br"
              aria-invalid={Boolean(errors.email)}
              className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-4 py-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            {errors.email && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-red-700">
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="client-whatsapp"
              className="mb-1.5 block text-sm font-semibold text-[var(--ink-primary)]"
            >
              Telefone com WhatsApp <span className="text-red-700">*</span>
            </label>
            <input
              id="client-whatsapp"
              type="tel"
              autoComplete="tel"
              value={whatsapp}
              onChange={(e) => handleFieldChange("whatsapp", e.target.value)}
              placeholder="(11) 99999-9999"
              aria-invalid={Boolean(errors.whatsapp)}
              className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-4 py-3 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            {errors.whatsapp && (
              <p role="alert" className="mt-1.5 text-xs font-medium text-red-700">
                {errors.whatsapp}
              </p>
            )}
          </div>
        </div>

        {/* Objetivo da Construção: Morar ou Investir */}
        <div className="space-y-2.5">
          <p className="text-sm font-semibold text-[var(--ink-primary)]">
            Qual é o objetivo da sua construção? <span className="text-red-700">*</span>
          </p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => handlePurposeChange("morar")}
              aria-pressed={constructionPurpose === "morar"}
              className={`flex items-start gap-3 rounded-lg border p-4 text-left transition-colors ${
                constructionPurpose === "morar"
                  ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent-primary)]"
                  : "border-[var(--border-strong)] bg-white hover:border-[var(--accent-primary)]"
              }`}
            >
              <span
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${
                  constructionPurpose === "morar"
                    ? "bg-[var(--accent-primary)] text-white"
                    : "bg-[var(--surface-subtle)] text-[var(--ink-secondary)]"
                }`}
              >
                <HouseLine size={18} weight="bold" aria-hidden="true" />
              </span>
              <div>
                <span className="block text-sm font-semibold text-[var(--ink-primary)]">
                  Construir para morar
                </span>
                <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">
                  Casa própria para residência fixa ou veraneio da família.
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handlePurposeChange("investir")}
              aria-pressed={constructionPurpose === "investir"}
              className={`flex items-start gap-3 rounded-lg border p-4 text-left transition-colors ${
                constructionPurpose === "investir"
                  ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent-primary)]"
                  : "border-[var(--border-strong)] bg-white hover:border-[var(--accent-primary)]"
              }`}
            >
              <span
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md ${
                  constructionPurpose === "investir"
                    ? "bg-[var(--accent-primary)] text-white"
                    : "bg-[var(--surface-subtle)] text-[var(--ink-secondary)]"
                }`}
              >
                <Buildings size={18} weight="bold" aria-hidden="true" />
              </span>
              <div>
                <span className="block text-sm font-semibold text-[var(--ink-primary)]">
                  Construir para investir
                </span>
                <span className="mt-0.5 block text-xs text-[var(--ink-muted)]">
                  Imóvel voltado para venda, valorização patrimonial ou locação.
                </span>
              </div>
            </button>
          </div>
          {errors.constructionPurpose && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {errors.constructionPurpose}
            </p>
          )}
        </div>

        <div className="flex flex-col items-start justify-between gap-4 border-t border-[var(--border-subtle)] pt-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
            <CheckCircle
              size={16}
              weight="fill"
              className="text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <span>Salvamento automático ativado neste dispositivo.</span>
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[48px] w-full items-center justify-center rounded-lg bg-[var(--accent-primary)] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[var(--accent-hover)] sm:w-auto"
          >
            CONTINUAR
          </button>
        </div>
      </form>
    </section>
  );
}
