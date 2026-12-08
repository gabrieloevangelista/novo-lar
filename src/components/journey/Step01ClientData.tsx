"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Buildings,
  Check,
  HouseLine,
  KeyReturn,
} from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import { isValidCpfCnpj, maskCpfCnpjBR, maskPhoneBR } from "@/lib/integrations";

const SUBSTEP_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const TOTAL_SUBSTEPS = 5;

export function Step01ClientData() {
  const { activeJourney, updateActiveJourney, consolidateActiveJourney } = usePlatform();
  const prefersReduced = useReducedMotion();

  const { fullName, email, whatsapp, document = "", constructionPurpose = "" } =
    activeJourney.client;

  // Se o cliente já preencheu tudo e voltou à Etapa 01, abre no modo revisão/edição rápida
  const isAlreadyComplete =
    fullName.trim().length >= 3 &&
    isValidCpfCnpj(document) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
    whatsapp.replace(/\D/g, "").length >= 10 &&
    Boolean(constructionPurpose);

  const [subStep, setSubStep] = useState<number>(isAlreadyComplete ? 4 : 0);
  const [subDir, setSubDir] = useState<1 | -1>(1);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [subStep]);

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
    if (error) setError(null);
  };

  const finishStep01 = (purpose: "morar" | "investir") => {
    consolidateActiveJourney();
    updateActiveJourney(
      (prev) => ({
        ...prev,
        client: {
          ...prev.client,
          constructionPurpose: purpose,
        },
        currentStep: Math.max(prev.currentStep, 2),
      }),
      `Concluiu identificação pessoal (Etapa 01 - objetivo: ${purpose})`
    );
  };

  const validateAndNext = () => {
    if (subStep === 0) {
      if (fullName.trim().length < 3) {
        setError("Informe seu nome completo ou Razão Social (mínimo 3 caracteres).");
        return;
      }
    } else if (subStep === 1) {
      if (!isValidCpfCnpj(document)) {
        setError("Informe um CPF (11 dígitos) ou CNPJ (14 dígitos) válido.");
        return;
      }
    } else if (subStep === 2) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setError("Informe um endereço de e-mail válido.");
        return;
      }
    } else if (subStep === 3) {
      if (whatsapp.replace(/\D/g, "").length < 10) {
        setError("Informe um WhatsApp válido com DDD.");
        return;
      }
    } else if (subStep === 4) {
      if (!constructionPurpose) {
        setError("Selecione se pretende construir para morar ou investir.");
        return;
      }
      finishStep01(constructionPurpose);
      return;
    }

    setError(null);
    setSubDir(1);
    setSubStep((s) => Math.min(TOTAL_SUBSTEPS - 1, s + 1));
  };

  const handleBack = () => {
    setError(null);
    setSubDir(-1);
    setSubStep((s) => Math.max(0, s - 1));
  };

  const handleChoosePurpose = (purpose: "morar" | "investir") => {
    setError(null);
    updateActiveJourney((prev) => ({
      ...prev,
      client: {
        ...prev.client,
        constructionPurpose: purpose,
      },
    }));
    // Avança com um breve respiro visual (assinatura Typeform)
    window.setTimeout(() => {
      finishStep01(purpose);
    }, 220);
  };

  // Atalhos A / B na pergunta de objetivo
  useEffect(() => {
    if (subStep !== 4) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "a") {
        e.preventDefault();
        handleChoosePurpose("morar");
      } else if (key === "b") {
        e.preventDefault();
        handleChoosePurpose("investir");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const docDigits = document.replace(/\D/g, "").length;
  const docTypeLabel = docDigits > 11 ? "CNPJ" : "CPF";
  const firstName = fullName.trim().split(/\s+/)[0] || "";

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    validateAndNext();
  };

  return (
    <section aria-labelledby="step-01-heading" className="min-h-[340px] flex flex-col justify-between">
      {/* Indicador de sub-etapas estilo Typeform */}
      <div className="mb-8 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 items-center rounded-md bg-[#182932] px-2 font-mono text-[11px] font-bold text-[#5cd5d9]">
            01.{subStep + 1}
          </span>
          <span className="text-xs font-medium text-[var(--ink-muted)]">
            Identificação • Pergunta {subStep + 1} de {TOTAL_SUBSTEPS}
          </span>
        </div>

        <div className="flex items-center gap-1.5" aria-hidden="true">
          {Array.from({ length: TOTAL_SUBSTEPS }, (_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (idx <= subStep || isAlreadyComplete) {
                  setSubDir(idx < subStep ? -1 : 1);
                  setError(null);
                  setSubStep(idx);
                }
              }}
              aria-label={`Ir para pergunta ${idx + 1}`}
              className={`h-1.5 rounded-full transition-all ${
                idx === subStep
                  ? "w-7 bg-[#182932]"
                  : idx < subStep
                    ? "w-2.5 bg-[#5cd5d9]"
                    : "w-2 bg-[#dce6ea]"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Pergunta ativa com transição vertical */}
      <form onSubmit={handleFormSubmit} noValidate className="flex-1">
        <AnimatePresence mode="wait" custom={subDir}>
          <motion.div
            key={subStep}
            custom={subDir}
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: subDir * 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: subDir * -18 }}
            transition={{ duration: 0.28, ease: SUBSTEP_EASE }}
            className="space-y-6"
          >
            {subStep === 0 && (
              <div className="space-y-5">
                <div>
                  <h1
                    id="step-01-heading"
                    className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-3xl"
                  >
                    Vamos começar a viabilizar seu Novo Lar. Como podemos te chamar?
                  </h1>
                  <p className="mt-2 text-sm text-[var(--ink-muted)]">
                    Informe seu nome completo ou Razão Social.
                  </p>
                </div>

                <input
                  ref={inputRef}
                  id="client-fullname"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => handleFieldChange("fullName", e.target.value)}
                  placeholder="Digite seu nome completo..."
                  className="w-full border-b-2 border-[#c9d6dc] bg-transparent py-3 text-xl font-medium text-[var(--ink-primary)] placeholder:text-[#9cb0b9] transition-colors focus:border-[#182932] focus:outline-none sm:text-2xl"
                />
              </div>
            )}

            {subStep === 1 && (
              <div className="space-y-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h1
                      id="step-01-heading"
                      className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-3xl"
                    >
                      {firstName ? `Prazer, ${firstName}. ` : ""}Qual é o seu CPF ou CNPJ?
                    </h1>
                    {docDigits > 0 && (
                      <span className="shrink-0 rounded-full bg-[#e6f7f8] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#182932]">
                        {docTypeLabel}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-[var(--ink-muted)]">
                    Usado apenas para evitar duplicidade do seu dossiê e organizar sua viabilidade.
                  </p>
                </div>

                <input
                  ref={inputRef}
                  id="client-document"
                  type="text"
                  inputMode="numeric"
                  value={document}
                  onChange={(e) => handleFieldChange("document", e.target.value)}
                  placeholder="000.000.000-00"
                  className="w-full border-b-2 border-[#c9d6dc] bg-transparent py-3 font-mono text-xl font-medium text-[var(--ink-primary)] placeholder:font-sans placeholder:text-[#9cb0b9] transition-colors focus:border-[#182932] focus:outline-none sm:text-2xl"
                />
              </div>
            )}

            {subStep === 2 && (
              <div className="space-y-5">
                <div>
                  <h1
                    id="step-01-heading"
                    className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-3xl"
                  >
                    Qual é o seu melhor e-mail?
                  </h1>
                  <p className="mt-2 text-sm text-[var(--ink-muted)]">
                    Você receberá seu protocolo e poderá retomar a jornada quando quiser.
                  </p>
                </div>

                <input
                  ref={inputRef}
                  id="client-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => handleFieldChange("email", e.target.value)}
                  placeholder="voce@exemplo.com.br"
                  className="w-full border-b-2 border-[#c9d6dc] bg-transparent py-3 text-xl font-medium text-[var(--ink-primary)] placeholder:text-[#9cb0b9] transition-colors focus:border-[#182932] focus:outline-none sm:text-2xl"
                />
              </div>
            )}

            {subStep === 3 && (
              <div className="space-y-5">
                <div>
                  <h1
                    id="step-01-heading"
                    className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-3xl"
                  >
                    E o seu número de WhatsApp?
                  </h1>
                  <p className="mt-2 text-sm text-[var(--ink-muted)]">
                    Para agilizar agendamentos, envio de propostas e contato com parceiros.
                  </p>
                </div>

                <input
                  ref={inputRef}
                  id="client-whatsapp"
                  type="tel"
                  autoComplete="tel"
                  value={whatsapp}
                  onChange={(e) => handleFieldChange("whatsapp", e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="w-full border-b-2 border-[#c9d6dc] bg-transparent py-3 font-mono text-xl font-medium text-[var(--ink-primary)] placeholder:font-sans placeholder:text-[#9cb0b9] transition-colors focus:border-[#182932] focus:outline-none sm:text-2xl"
                />
              </div>
            )}

            {subStep === 4 && (
              <div className="space-y-5">
                <div>
                  <h1
                    id="step-01-heading"
                    className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-3xl"
                  >
                    Qual é o objetivo da sua construção?
                  </h1>
                  <p className="mt-2 text-sm text-[var(--ink-muted)]">
                    Escolha uma opção abaixo (ou pressione <kbd className="rounded border border-[#c9d6dc] px-1.5 py-0.5 font-mono text-[11px]">A</kbd> / <kbd className="rounded border border-[#c9d6dc] px-1.5 py-0.5 font-mono text-[11px]">B</kbd>).
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => handleChoosePurpose("morar")}
                    aria-pressed={constructionPurpose === "morar"}
                    className={`group flex items-start gap-3.5 rounded-xl border-2 p-5 text-left transition-all ${
                      constructionPurpose === "morar"
                        ? "border-[#182932] bg-[#e6f7f8]/70"
                        : "border-[#dce6ea] bg-white hover:border-[#182932]/60 hover:bg-[#f7f9fa]"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-bold ${
                        constructionPurpose === "morar"
                          ? "border-[#182932] bg-[#182932] text-[#5cd5d9]"
                          : "border-[#c4cfd4] bg-white text-[#182932]"
                      }`}
                    >
                      A
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-base font-semibold text-[var(--ink-primary)]">
                          <HouseLine size={18} weight="duotone" aria-hidden="true" />
                          Construir para morar
                        </span>
                        {constructionPurpose === "morar" && (
                          <Check size={16} weight="bold" className="text-[#182932]" />
                        )}
                      </div>
                      <span className="mt-1 block text-xs leading-relaxed text-[var(--ink-muted)]">
                        Casa própria para residência fixa ou lazer da família no campo.
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleChoosePurpose("investir")}
                    aria-pressed={constructionPurpose === "investir"}
                    className={`group flex items-start gap-3.5 rounded-xl border-2 p-5 text-left transition-all ${
                      constructionPurpose === "investir"
                        ? "border-[#182932] bg-[#e6f7f8]/70"
                        : "border-[#dce6ea] bg-white hover:border-[#182932]/60 hover:bg-[#f7f9fa]"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-bold ${
                        constructionPurpose === "investir"
                          ? "border-[#182932] bg-[#182932] text-[#5cd5d9]"
                          : "border-[#c4cfd4] bg-white text-[#182932]"
                      }`}
                    >
                      B
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 text-base font-semibold text-[var(--ink-primary)]">
                          <Buildings size={18} weight="duotone" aria-hidden="true" />
                          Construir para investir
                        </span>
                        {constructionPurpose === "investir" && (
                          <Check size={16} weight="bold" className="text-[#182932]" />
                        )}
                      </div>
                      <span className="mt-1 block text-xs leading-relaxed text-[var(--ink-muted)]">
                        Imóvel voltado para venda, valorização patrimonial ou locação.
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {error && (
              <p role="alert" className="text-xs font-semibold text-red-700">
                {error}
              </p>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Ações da pergunta */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-5">
          {subStep > 0 ? (
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-canvas)]"
            >
              <ArrowLeft size={15} weight="bold" aria-hidden="true" />
              Voltar
            </button>
          ) : (
            <span className="text-xs text-[var(--ink-muted)]">
              Salvamento automático ativado.
            </span>
          )}

          {subStep < 4 && (
            <div className="flex items-center gap-3">
              <button
                type="submit"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#182932] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1f3743]"
              >
                <span>OK</span>
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </button>
              <span className="hidden items-center gap-1 text-[11px] text-[var(--ink-muted)] sm:inline-flex">
                pressione <strong>Enter</strong>
                <KeyReturn size={13} aria-hidden="true" />
              </span>
            </div>
          )}
        </div>
      </form>
    </section>
  );
}
