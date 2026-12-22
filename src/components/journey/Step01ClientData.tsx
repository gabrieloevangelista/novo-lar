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
import { isFullName, isValidCpfCnpj, maskCpfCnpjBR } from "@/lib/integrations";
import {
  PHONE_COUNTRIES,
  composePhone,
  findCountry,
  isValidPhone,
  splitPhone,
} from "@/lib/phoneCountries";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { findOpenJourneyForClient } from "@/lib/leads";

const SUBSTEP_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const TOTAL_SUBSTEPS = 7;

const PROFESSION_OPTIONS = [
  "Empresário(a) / Sócio(a)",
  "Executivo(a) / Diretor(a)",
  "Médico(a) / Área da Saúde",
  "Engenheiro(a) / Arquiteto(a)",
  "Advogado(a) / Área Jurídica",
  "Tecnologia / TI",
  "Agronegócio / Produtor Rural",
  "Servidor(a) Público(a)",
  "Profissional Liberal / Autônomo(a)",
  "Investidor(a) / Mercado Financeiro",
  "Outro",
];

const FAMILY_INCOME_OPTIONS = [
  "Até R$ 5.000/mês",
  "R$ 5.000 a R$ 10.000/mês",
  "R$ 10.000 a R$ 20.000/mês",
  "R$ 20.000 a R$ 35.000/mês",
  "R$ 35.000 a R$ 60.000/mês",
  "R$ 60.000 a R$ 100.000/mês",
  "Acima de R$ 100.000/mês",
  "Prefiro informar depois ao consultor",
];

export function Step01ClientData() {
  const {
    journeys,
    activeJourney,
    updateActiveJourney,
    resumeJourneyById,
  } = usePlatform();
  const prefersReduced = useReducedMotion();

  const {
    fullName,
    email,
    whatsapp,
    document = "",
    profession = "",
    familyIncome = "",
    constructionPurpose = "",
  } = activeJourney.client;

  const [allowNewChoice, setAllowNewChoice] = useState(false);
  const existingOpenJourney = allowNewChoice
    ? null
    : findOpenJourneyForClient(journeys, activeJourney.client, activeJourney.id);

  // Se o cliente já preencheu tudo e voltou à Etapa 01, abre no modo revisão/edição rápida
  const isAlreadyComplete =
    isFullName(fullName) &&
    isValidCpfCnpj(document) &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) &&
    isValidPhone(whatsapp) &&
    profession.trim().length >= 2 &&
    Boolean(familyIncome) &&
    Boolean(constructionPurpose);

  const [subStep, setSubStep] = useState<number>(isAlreadyComplete ? 6 : 0);
  const [subDir, setSubDir] = useState<1 | -1>(1);
  const [error, setError] = useState<string | null>(null);
  const [customProfessionMode, setCustomProfessionMode] = useState<boolean>(
    Boolean(profession && !PROFESSION_OPTIONS.includes(profession))
  );
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [subStep]);

  const handleFieldChange = (
    field: "fullName" | "email" | "whatsapp" | "document" | "profession" | "familyIncome",
    value: string
  ) => {
    const formatted =
      field === "document"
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

  const [phoneIso, setPhoneIso] = useState<string>(() => splitPhone(whatsapp).country.iso);
  const phoneCountry = findCountry(phoneIso);
  const phoneNational = whatsapp.trim().startsWith(`+${phoneCountry.dial}`)
    ? whatsapp.trim().slice(phoneCountry.dial.length + 1).trim()
    : whatsapp.trim().startsWith("+")
      ? splitPhone(whatsapp).national
      : whatsapp;

  const handlePhoneNational = (value: string) => {
    handleFieldChange("whatsapp", composePhone(phoneCountry, value));
  };

  const handlePhoneCountry = (iso: string) => {
    setPhoneIso(iso);
    const next = findCountry(iso);
    handleFieldChange("whatsapp", composePhone(next, splitPhone(whatsapp).national));
  };

  const finishStep01 = (purpose: "morar" | "investir") => {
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
      if (!isFullName(fullName)) {
        setError("O nome completo é obrigatório. Informe nome e sobrenome (ou a Razão Social).");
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
      if (!isValidPhone(whatsapp)) {
        setError("Informe o WhatsApp completo: país (DDI), DDD e número.");
        return;
      }
    } else if (subStep === 4) {
      if (profession.trim().length < 2) {
        setError("Informe sua profissão ou cargo atual.");
        return;
      }
    } else if (subStep === 5) {
      if (!familyIncome) {
        setError("Selecione uma faixa aproximada de renda familiar.");
        return;
      }
    } else if (subStep === 6) {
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
    if (subStep !== 6) return;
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

      {/* Pergunta ao cliente caso já exista ficha em aberto */}
      {existingOpenJourney && (
        <div
          role="region"
          aria-label="Ficha em aberto encontrada"
          className="mb-6 rounded-xl border border-[#182932]/20 bg-[#f0f7f8] p-4 sm:p-5"
        >
          <p className="text-sm font-bold text-[#182932]">
            Encontramos uma ficha em aberto no seu cadastro
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Você já tem uma jornada ativa na{" "}
            <strong>Etapa {String(existingOpenJourney.currentStep).padStart(2, "0")}/13</strong>
            {existingOpenJourney.protocol ? ` (Protocolo ${existingOpenJourney.protocol})` : ""}.
            Deseja continuar seu cadastro anterior ou começar uma nova ficha? (Todas as suas fichas
            ficam organizadas no mesmo histórico.)
          </p>
          <div className="mt-4 flex flex-col gap-3 sm:mt-3.5 sm:flex-row sm:flex-wrap sm:gap-2.5">
            <button
              type="button"
              onClick={() => resumeJourneyById(existingOpenJourney.id)}
              className="inline-flex min-h-[52px] w-full items-center justify-center rounded-xl bg-[#182932] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1f3743] sm:min-h-[40px] sm:w-auto sm:rounded-lg sm:px-4 sm:py-2 sm:text-xs"
            >
              Continuar ficha em aberto
            </button>
            <button
              type="button"
              onClick={() => setAllowNewChoice(true)}
              className="inline-flex min-h-[52px] w-full items-center justify-center rounded-xl border border-[#182932]/30 bg-white px-5 py-3 text-sm font-semibold text-[#182932] transition-colors hover:bg-[#e6f2f4] sm:min-h-[40px] sm:w-auto sm:rounded-lg sm:px-4 sm:py-2 sm:text-xs"
            >
              Começar uma nova ficha
            </button>
          </div>
        </div>
      )}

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

                <div className="flex items-end gap-3">
                  <div className="relative shrink-0">
                    <span
                      aria-hidden="true"
                      className="flex min-h-[44px] items-center gap-1.5 border-b-2 border-[#c9d6dc] py-3 font-mono text-base font-medium text-[var(--ink-primary)] sm:text-lg"
                    >
                      <CountryFlag iso={phoneCountry.iso} className="h-4 w-6 shrink-0 rounded-[2px]" />
                      <span>+{phoneCountry.dial}</span>
                    </span>
                    <select
                      id="client-whatsapp-country"
                      aria-label="País do telefone (DDI)"
                      autoComplete="tel-country-code"
                      value={phoneCountry.iso}
                      onChange={(e) => handlePhoneCountry(e.target.value)}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    >
                      {PHONE_COUNTRIES.map((c) => (
                        <option key={c.iso} value={c.iso}>
                          {c.name} +{c.dial}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    ref={inputRef}
                    id="client-whatsapp"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel-national"
                    aria-label="WhatsApp com DDD"
                    value={phoneNational}
                    onChange={(e) => handlePhoneNational(e.target.value)}
                    placeholder={phoneCountry.iso === "BR" ? "(11) 99999-9999" : "Número com DDD"}
                    className="min-w-0 flex-1 border-b-2 border-[#c9d6dc] bg-transparent py-3 font-mono text-xl font-medium text-[var(--ink-primary)] placeholder:font-sans placeholder:text-[#9cb0b9] transition-colors focus:border-[#182932] focus:outline-none sm:text-2xl"
                  />
                </div>
                <p className="text-xs text-[var(--ink-muted)]">
                  Obrigatório: país (DDI), DDD e número completo. Aceitamos telefones de qualquer país.
                </p>
              </div>
            )}

            {subStep === 4 && (
              <div className="space-y-4">
                <div>
                  <h1
                    id="step-01-heading"
                    className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-3xl"
                  >
                    Qual é a sua profissão ou cargo atual?
                  </h1>
                  <p className="mt-2 text-sm text-[var(--ink-muted)]">
                    Essa informação ajuda nossos parceiros financeiros a estruturar a melhor
                    condição de viabilidade para o seu perfil.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {PROFESSION_OPTIONS.map((option) => {
                    const isOther = option === "Outro";
                    const active = isOther
                      ? customProfessionMode
                      : !customProfessionMode && profession === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          setError(null);
                          if (isOther) {
                            setCustomProfessionMode(true);
                            if (PROFESSION_OPTIONS.includes(profession)) {
                              handleFieldChange("profession", "");
                            }
                            window.setTimeout(() => inputRef.current?.focus(), 80);
                          } else {
                            setCustomProfessionMode(false);
                            handleFieldChange("profession", option);
                            setSubDir(1);
                            window.setTimeout(() => setSubStep(5), 180);
                          }
                        }}
                        aria-pressed={active}
                        className={`flex items-center justify-between gap-2 rounded-xl border-2 px-4 py-3 text-left text-sm font-medium transition-all ${
                          active
                            ? "border-[#182932] bg-[#e6f7f8]/70 text-[#182932]"
                            : "border-[#dce6ea] bg-white text-[var(--ink-primary)] hover:border-[#182932]/50 hover:bg-[#f7f9fa]"
                        }`}
                      >
                        <span>{option}</span>
                        {active && (
                          <Check size={16} weight="bold" className="shrink-0 text-[#182932]" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {customProfessionMode && (
                  <div className="pt-2">
                    <label
                      htmlFor="custom-profession"
                      className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]"
                    >
                      Informe sua profissão ou cargo:
                    </label>
                    <input
                      id="custom-profession"
                      ref={inputRef}
                      type="text"
                      autoComplete="organization-title"
                      value={profession}
                      onChange={(e) => handleFieldChange("profession", e.target.value)}
                      placeholder="Digite sua profissão..."
                      className="w-full border-b-2 border-[#c9d6dc] bg-transparent py-2.5 text-lg font-medium text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]/60 transition-colors focus:border-[#182932] focus:outline-none"
                    />
                  </div>
                )}
              </div>
            )}

            {subStep === 5 && (
              <div className="space-y-4">
                <div>
                  <h1
                    id="step-01-heading"
                    className="text-2xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-3xl"
                  >
                    Qual é a faixa de renda familiar mensal?
                  </h1>
                  <p className="mt-2 text-sm text-[var(--ink-muted)]">
                    Dado sigiloso protegido pela LGPD, utilizado exclusivamente para apoiar
                    simulações com parceiros de crédito e estruturação financeira.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {FAMILY_INCOME_OPTIONS.map((option) => {
                    const active = familyIncome === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => {
                          handleFieldChange("familyIncome", option);
                          setSubDir(1);
                          window.setTimeout(() => setSubStep(6), 180);
                        }}
                        aria-pressed={active}
                        className={`flex items-center justify-between gap-2 rounded-xl border-2 px-4 py-3.5 text-left text-sm font-medium transition-all ${
                          active
                            ? "border-[#182932] bg-[#e6f7f8]/70 text-[#182932]"
                            : "border-[#dce6ea] bg-white text-[var(--ink-primary)] hover:border-[#182932]/50 hover:bg-[#f7f9fa]"
                        }`}
                      >
                        <span>{option}</span>
                        {active && <Check size={16} weight="bold" className="shrink-0 text-[#182932]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {subStep === 6 && (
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

          {subStep < 6 && (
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
