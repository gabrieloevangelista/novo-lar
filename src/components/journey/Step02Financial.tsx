"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bank,
  Buildings,
  CheckCircle,
  Compass,
  CurrencyCircleDollar,
  Handshake,
  WhatsappLogo,
} from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import type { FinancialModality } from "@/types/platform";
import { buildWhatsAppUrl } from "@/lib/integrations";
import { CapitalizationGuide } from "@/components/journey/CapitalizationGuide";
import { CAPITAL_ANSWER_PREFIX } from "@/lib/capitalRecommendation";

const MODALITIES: Array<{
  code: FinancialModality;
  title: string;
  description: string;
  icon: React.ElementType;
}> = [
    {
      code: "CAPITAL_PROPRIO",
      title: "Capital Próprio",
      description: "Tenho recursos próprios disponíveis para investir na construção.",
      icon: CurrencyCircleDollar,
    },
    {
      code: "FINANCIAMENTO_CAIXA",
      title: "Financiamento Caixa",
      description: "Quero utilizar financiamento imobiliário da Caixa Econômica Federal.",
      icon: Bank,
    },
    {
      code: "CONSORCIO",
      title: "Consórcio (Carta de Crédito)",
      description: "Tenho ou pretendo utilizar uma carta de crédito de consórcio.",
      icon: Handshake,
    },
    {
      code: "HOME_EQUITY",
      title: "Home Equity (Crédito com Garantia de Imóvel)",
      description: "Quero utilizar crédito de uma instituição financeira com garantia de um imóvel.",
      icon: Buildings,
    },
    {
      code: "ORIENTACAO_FINANCEIRA",
      title: "Preciso de Orientação Financeira",
      description:
        "Quero conhecer as alternativas disponíveis e conversar com profissionais especializados para estruturar o capital necessário.",
      icon: Compass,
    },
  ];

const MIN_CAPITAL_PROPRIO = 300000;

const CAPITAL_PRESETS = [
  { value: 300000, label: "R$ 300 mil" },
  { value: 500000, label: "R$ 500 mil" },
  { value: 1500000, label: "R$ 1,5 milhão" },
  { value: 5000000, label: "R$ 5 milhões" },
  { value: 10000000, label: "R$ 10 milhões" },
  { value: 15000000, label: "Acima de R$ 15 milhões" },
];

function formatCurrencyInput(value: number | null | undefined): string {
  if (value === null || value === undefined) return "";
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function Step02Financial() {
  const { activeJourney, financialConsultants, updateActiveJourney, goToStep } =
    usePlatform();
  const [error, setError] = useState<string | null>(null);

  const fin = activeJourney.financial;
  const activeConsultants = financialConsultants.filter((c) => c.active).slice(0, 4);

  const selectModality = (modality: FinancialModality) => {
    setError(null);
    updateActiveJourney(
      (prev) => ({
        ...prev,
        financial: {
          ...prev.financial,
          modality,
          status:
            modality === "ORIENTACAO_FINANCEIRA" ? "EM_ESTRUTURACAO" : "DECLARADO",
          // Ao trocar de modalidade, zera as respostas da modalidade, mas mantém as da capitalização
          answers:
            prev.financial.modality === modality
              ? prev.financial.answers
              : Object.fromEntries(
                  Object.entries(prev.financial.answers).filter(([key]) =>
                    key.startsWith(CAPITAL_ANSWER_PREFIX)
                  )
                ),
        },
      }),
      `Selecionou modalidade financeira: ${modality}`
    );
  };

  const setAnswer = (key: string, value: string | boolean | number) => {
    setError(null);
    updateActiveJourney((prev) => ({
      ...prev,
      financial: {
        ...prev.financial,
        answers: {
          ...prev.financial.answers,
          [key]: value,
        },
      },
    }));
  };

  const handleRequestConsultantIndication = (consultantId?: string) => {
    setError(null);
    const now = new Date().toISOString();
    updateActiveJourney(
      (prev) => {
        const nextIds =
          consultantId && !prev.financial.requestedConsultantIds.includes(consultantId)
            ? [...prev.financial.requestedConsultantIds, consultantId]
            : prev.financial.requestedConsultantIds;
        return {
          ...prev,
          financial: {
            ...prev.financial,
            modality: "ORIENTACAO_FINANCEIRA",
            status: "EM_ESTRUTURACAO",
            requestedConsultantIds: nextIds,
            consultantIndicationRequestedAt: now,
          },
        };
      },
      "Solicitou indicação de orientação financeira (status: EM ESTRUTURAÇÃO)"
    );
  };

  const handleContinue = () => {
    if (!fin.modality) {
      setError("Escolha como pretende investir na sua construção.");
      return;
    }
    if (fin.modality === "CAPITAL_PROPRIO") {
      if (fin.approximateAmount === null || fin.approximateAmount < MIN_CAPITAL_PROPRIO) {
        setError(
          "O valor mínimo disponível para Capital Próprio é de R$ 300 mil. Selecione uma das opções ou informe um valor a partir de R$ 300.000."
        );
        return;
      }
    } else if (fin.modality === "ORIENTACAO_FINANCEIRA") {
      if (!fin.consultantIndicationRequestedAt) {
        setError(
          "Solicite uma indicação de orientação financeira abaixo para liberar a próxima etapa."
        );
        return;
      }
    } else if (
      Object.keys(fin.answers).filter((k) => !k.startsWith(CAPITAL_ANSWER_PREFIX)).length === 0
    ) {
      setError("Responda às perguntas da modalidade escolhida antes de continuar.");
      return;
    }

    goToStep(3);
  };

  const renderYesNo = (fieldKey: string, label: string) => {
    const val = fin.answers[fieldKey];
    return (
      <div className="space-y-1.5">
        <p className="text-sm font-semibold text-[var(--ink-primary)]">{label}</p>
        <div className="flex flex-wrap gap-2">
          {["Sim", "Não", "Em andamento"].map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setAnswer(fieldKey, option)}
              className={`min-h-[40px] rounded-lg border px-4 py-2 text-xs font-semibold transition-colors ${val === option
                ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                : "border-[var(--border-strong)] bg-white text-[var(--ink-secondary)] hover:border-[var(--ink-primary)]"
                }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <section aria-labelledby="step-02-heading" className="space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <span className="text-xs font-medium text-[var(--ink-muted)]">
          Etapa 02 de 12
        </span>
        <h1
          id="step-02-heading"
          className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl"
        >
          Como você pretende investir na sua construção?
        </h1>
        <p className="mt-2 max-w-[64ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
          A viabilização da construção começa pela estruturação do recurso. Escolha qual caminho
          você pretende utilizar para captar ou alocar o capital da obra.
        </p>
      </div>

      {/* Cards das 5 opções */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {MODALITIES.map((item) => {
          const Icon = item.icon;
          const selected = fin.modality === item.code;
          return (
            <button
              key={item.code}
              type="button"
              onClick={() => selectModality(item.code)}
              aria-pressed={selected}
              className={`flex items-start gap-3.5 rounded-xl border p-4 text-left transition-all ${selected
                ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent-primary)]"
                : "border-[var(--border-subtle)] bg-white hover:border-[var(--border-strong)]"
                } ${item.code === "ORIENTACAO_FINANCEIRA" ? "sm:col-span-2" : ""}`}
            >
              <span
                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${selected
                  ? "bg-[var(--accent-primary)] text-white"
                  : "bg-[var(--surface-subtle)] text-[var(--ink-primary)]"
                  }`}
              >
                <Icon size={20} weight="bold" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--ink-primary)]">{item.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {item.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Perguntas condicionais por modalidade */}
      {fin.modality === "CAPITAL_PROPRIO" && (
        <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5">
          <h2 className="text-sm font-bold text-[var(--ink-primary)]">
            Detalhes do Capital Próprio
          </h2>
          {renderYesNo("valorDisponivel", "Já possui o valor disponível?")}
          <div className="space-y-1.5">
            <p className="text-sm font-semibold text-[var(--ink-primary)]">
              Possui o capital total ou pretende utilizar recursos gradualmente?
            </p>
            <div className="flex flex-wrap gap-2">
              {["Capital total disponível", "Utilizar recursos gradualmente"].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setAnswer("formatoCapital", opt)}
                  className={`min-h-[40px] rounded-lg border px-4 py-2 text-xs font-semibold ${fin.answers.formatoCapital === opt
                    ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                    : "border-[var(--border-strong)] bg-white text-[var(--ink-secondary)]"
                    }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <div>
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                Qual o valor aproximado disponível? <span className="text-red-700">*</span>
              </p>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Valor mínimo: <strong>R$ 300 mil</strong>. Selecione uma faixa ou informe o valor exato abaixo.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {CAPITAL_PRESETS.map((preset) => {
                const selected = fin.approximateAmount === preset.value;
                return (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => {
                      setError(null);
                      updateActiveJourney((prev) => ({
                        ...prev,
                        financial: {
                          ...prev.financial,
                          approximateAmount: preset.value,
                          answers: {
                            ...prev.financial.answers,
                            valorAproximado: preset.value,
                            faixaCapital: preset.label,
                          },
                        },
                      }));
                    }}
                    aria-pressed={selected}
                    className={`min-h-[42px] rounded-lg border px-4 py-2 text-xs font-semibold transition-colors ${
                      selected
                        ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                        : "border-[var(--border-strong)] bg-white text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <div className="max-w-xs">
              <label
                htmlFor="fin-amount"
                className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Ou digite outro valor (mínimo R$ 300.000)
              </label>
              <input
                id="fin-amount"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={formatCurrencyInput(fin.approximateAmount)}
                onChange={(e) => {
                  setError(null);
                  const digits = e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 13);
                  const num = digits ? Number(digits) / 100 : null;
                  updateActiveJourney((prev) => ({
                    ...prev,
                    financial: {
                      ...prev.financial,
                      approximateAmount: num,
                      answers: { ...prev.financial.answers, valorAproximado: num || 0 },
                    },
                  }));
                }}
                placeholder="R$ 300.000,00"
                className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--ink-primary)]"
              />
            </div>
          </div>
        </div>
      )}

      {fin.modality === "FINANCIAMENTO_CAIXA" && (
        <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5">
          <h2 className="text-sm font-bold text-[var(--ink-primary)]">
            Detalhes do Financiamento Caixa
          </h2>
          {renderYesNo("financiamentoAprovado", "Já possui financiamento aprovado?")}
          {renderYesNo("iniciouProcesso", "Já iniciou o processo?")}
          {renderYesNo("precisaOrientacao", "Precisa de orientação?")}
        </div>
      )}

      {fin.modality === "CONSORCIO" && (
        <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5">
          <h2 className="text-sm font-bold text-[var(--ink-primary)]">
            Detalhes do Consórcio (Carta de Crédito)
          </h2>
          {renderYesNo("possuiCarta", "Já possui carta de crédito?")}
          {renderYesNo("cartaContemplada", "Está contemplada?")}
          {renderYesNo("aguardandoContemplacao", "Está aguardando contemplação?")}
          {renderYesNo("pretendeContratar", "Pretende contratar um consórcio?")}
        </div>
      )}

      {fin.modality === "HOME_EQUITY" && (
        <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5">
          <h2 className="text-sm font-bold text-[var(--ink-primary)]">
            Detalhes do Home Equity (Crédito com Garantia de Imóvel)
          </h2>
          {renderYesNo("possuiImovelGarantia", "Já possui imóvel que poderia utilizar como garantia?")}
          {renderYesNo("iniciouAnaliseCredito", "Já iniciou análise de crédito?")}
          {renderYesNo("possuiProposta", "Já possui proposta?")}
          {renderYesNo("precisaOrientacao", "Precisa de orientação?")}
        </div>
      )}

      {fin.modality === "ORIENTACAO_FINANCEIRA" && (
        <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                Vitrine de Consultores Financeiros Parceiros
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                Ao solicitar indicação, sua jornada seguirá com status financeiro{" "}
                <strong>EM ESTRUTURAÇÃO</strong> (indicação não equivale a crédito aprovado).
              </p>
            </div>
            {fin.consultantIndicationRequestedAt && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--accent-primary)]">
                <CheckCircle size={15} weight="fill" aria-hidden="true" />
                Status: EM ESTRUTURAÇÃO
              </span>
            )}
          </div>

          {activeConsultants.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {activeConsultants.map((consultant) => {
                const requested = fin.requestedConsultantIds.includes(consultant.id);
                const waUrl = buildWhatsAppUrl(
                  consultant.whatsapp,
                  `Olá ${consultant.name}, estou na jornada Novo Lar e gostaria de orientação financeira para viabilizar minha construção.`
                );
                return (
                  <div
                    key={consultant.id}
                    className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-white p-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-[var(--ink-primary)]">
                        {consultant.name}
                      </p>
                      <p className="text-xs font-medium text-[var(--accent-primary)]">
                        {consultant.specialty}
                        {consultant.company ? ` • ${consultant.company}` : ""}
                      </p>
                      {consultant.bio && (
                        <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {consultant.bio}
                        </p>
                      )}
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleRequestConsultantIndication(consultant.id)}
                        className={`min-h-[40px] flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${requested
                          ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                          : "bg-[var(--ink-primary)] text-white hover:bg-black"
                          }`}
                      >
                        {requested ? "Indicação solicitada" : "Solicitar indicação"}
                      </button>
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                        >
                          <WhatsappLogo size={15} weight="bold" aria-hidden="true" />
                          WhatsApp
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-white p-5">
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                Solicitar indicação da equipe de consultores parceiros
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Nossa equipe cadastrará e conectará você aos consultores financeiros parceiros
                adequados ao seu perfil. Você pode registrar sua solicitação agora e continuar sua
                jornada imediatamente.
              </p>
              <button
                type="button"
                onClick={() => handleRequestConsultantIndication()}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--ink-primary)] px-4 py-2.5 text-xs font-semibold text-white hover:bg-black"
              >
                {fin.consultantIndicationRequestedAt
                  ? "Solicitação registrada (EM ESTRUTURAÇÃO)"
                  : "Solicitar indicação financeira"}
              </button>
            </div>
          )}
        </div>
      )}

      <CapitalizationGuide />

      {error && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[var(--border-subtle)] pt-5 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={() => goToStep(1)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-white px-5 py-2.5 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Voltar
        </button>

        <button
          type="button"
          onClick={handleContinue}
          className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-[var(--accent-primary)] px-7 py-3 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
        >
          Continuar para terreno
        </button>
      </div>
    </section>
  );
}
