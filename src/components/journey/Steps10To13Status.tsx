"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle,
  ClipboardText,
  ClockCountdown,
  FilePdf,
  Handshake,
  MagnifyingGlass,
} from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import {
  CONTRACT_STATUS_LABELS,
  PROPOSAL_STATUS_LABELS,
  TECH_EVAL_STATUS_LABELS,
} from "@/lib/seedData";
import { formatCurrencyBRL, formatDateBR, formatDateTimeBR } from "@/lib/integrations";
import { DestinationHouseIllustration } from "@/components/DestinationHouseIllustration";

const SLA_HOURS = 72;
const SLA_MS = SLA_HOURS * 60 * 60 * 1000;

function AnalysisCountdown72h({
  submittedAt,
  protocol,
}: {
  submittedAt: string | null;
  protocol: string | null;
}) {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const startMs = submittedAt ? new Date(submittedAt).getTime() : nowMs;
  const safeStartMs = Number.isFinite(startMs) ? startMs : nowMs;
  const deadlineMs = safeStartMs + SLA_MS;
  const remainingMs = Math.max(0, deadlineMs - nowMs);
  const elapsedMs = Math.min(SLA_MS, Math.max(0, nowMs - safeStartMs));
  const remainingRatio = remainingMs / SLA_MS;
  const elapsedPercent = Math.min(100, Math.max(0, (elapsedMs / SLA_MS) * 100));

  const totalSeconds = Math.floor(remainingMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, "0");
  const isExpired = remainingMs === 0;

  // Geometria do relógio circular (SVG)
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - remainingRatio);

  return (
    <div className="overflow-hidden rounded-2xl border border-[#182932]/15 bg-[#182932] p-6 text-white shadow-[0_16px_40px_rgba(24,41,50,0.16)]">
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
        {/* Relógio circular com barra radial de 72h */}
        <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
          <svg
            viewBox="0 0 120 120"
            className="h-full w-full -rotate-90"
            aria-hidden="true"
          >
            {/* 12 marcações sutis de mostrador de relógio */}
            {Array.from({ length: 12 }, (_, idx) => {
              const angle = (idx * 30 * Math.PI) / 180;
              const x1 = 60 + Math.cos(angle) * 55;
              const y1 = 60 + Math.sin(angle) * 55;
              const x2 = 60 + Math.cos(angle) * 58;
              const y2 = 60 + Math.sin(angle) * 58;
              return (
                <line
                  key={idx}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth={idx % 3 === 0 ? "2" : "1.2"}
                  strokeLinecap="round"
                />
              );
            })}
            {/* Trilha de fundo */}
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="6"
            />
            {/* Barra circular de contagem regressiva */}
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="#5cd5d9"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-[stroke-dashoffset] duration-700 ease-out"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <ClockCountdown size={18} weight="duotone" className="text-[#5cd5d9]" aria-hidden="true" />
            <span className="mt-0.5 font-mono text-xl font-bold tabular-nums text-white">
              {hours}h
            </span>
            <span className="text-[10px] font-medium text-white/65">de 72h</span>
          </div>
        </div>

        {/* Informações de prazo + cronômetro digital + barra horizontal */}
        <div className="min-w-0 flex-1 space-y-3 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5cd5d9]/15 px-3 py-1 text-[11px] font-semibold text-[#5cd5d9]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#5cd5d9]" />
              Em análise pela equipe técnica
            </span>
            {protocol && (
              <span className="font-mono text-[11px] text-white/65">
                Protocolo {protocol}
              </span>
            )}
          </div>

          <div>
            <h2 className="text-lg font-medium tracking-tight text-white sm:text-xl">
              {isExpired
                ? "Retorno sendo finalizado pela nossa equipe"
                : "Prazo de retorno garantido em até 72 horas"}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-white/75">
              Nossa equipe está analisando o seu terreno, os projetos e a estrutura financeira para
              apresentar a proposta e a recomendação técnica ideal.
            </p>
          </div>

          {/* Cronômetro digital */}
          {!isExpired && (
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <div className="rounded-lg border border-white/15 bg-white/8 px-3 py-1.5 text-center">
                <span className="block font-mono text-lg font-bold tabular-nums text-white">
                  {pad(hours)}
                </span>
                <span className="text-[10px] uppercase tracking-wider text-white/60">Horas</span>
              </div>
              <span className="font-mono text-base font-bold text-[#5cd5d9]">:</span>
              <div className="rounded-lg border border-white/15 bg-white/8 px-3 py-1.5 text-center">
                <span className="block font-mono text-lg font-bold tabular-nums text-white">
                  {pad(minutes)}
                </span>
                <span className="text-[10px] uppercase tracking-wider text-white/60">Min</span>
              </div>
              <span className="font-mono text-base font-bold text-[#5cd5d9]">:</span>
              <div className="rounded-lg border border-white/15 bg-white/8 px-3 py-1.5 text-center">
                <span className="block font-mono text-lg font-bold tabular-nums text-[#5cd5d9]">
                  {pad(seconds)}
                </span>
                <span className="text-[10px] uppercase tracking-wider text-white/60">Seg</span>
              </div>
            </div>
          )}

          {/* Barra horizontal de acompanhamento do prazo */}
          <div className="space-y-1.5 pt-1">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/12">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#5cd5d9] to-[#8be9ec] transition-all duration-700"
                style={{ width: `${Math.max(4, Math.min(100, elapsedPercent))}%` }}
              />
            </div>
            <div className="flex flex-wrap justify-between gap-2 text-[11px] text-white/65">
              <span>Enviado: {formatDateTimeBR(submittedAt)}</span>
              <span>Previsão máxima: {formatDateTimeBR(new Date(deadlineMs).toISOString())}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const DECLINE_REASONS = [
  "Valor acima do orçamento planejado",
  "Prazo de execução mais longo",
  "Escopo técnico menos completo",
  "Preferi outro perfil de construtor",
];

export function Steps10To13Status({ stepNumber }: { stepNumber: 10 | 11 | 12 | 13 }) {
  const { activeJourney, goToStep, updateActiveJourney } = usePlatform();
  const [feedbackSaved, setFeedbackSaved] = useState(false);
  const [showAllProposals, setShowAllProposals] = useState(false);

  const formatProposalValue = (amount: number | null) =>
    typeof amount === "number" && amount > 0
      ? formatCurrencyBRL(amount)
      : "Detalhado no PDF";

  const handleSelectProposal = (proposalId: string, partnerLabel: string) => {
    const nowIso = new Date().toISOString();
    setFeedbackSaved(false);
    setShowAllProposals(false);
    updateActiveJourney(
      (prev) => ({
        ...prev,
        proposals: prev.proposals.map((p) => ({
          ...p,
          selectedByClient: p.id === proposalId,
          selectedAt: p.id === proposalId ? nowIso : null,
          declineReason: p.id === proposalId ? undefined : p.declineReason,
        })),
      }),
      `Cliente escolheu a proposta (${partnerLabel}) na Etapa 12`
    );
  };

  const handleSetDeclineReason = (reason: string) => {
    updateActiveJourney(
      (prev) => ({
        ...prev,
        proposals: prev.proposals.map((p) =>
          p.selectedByClient ? p : { ...p, declineReason: reason }
        ),
      }),
      `Informou feedback sobre propostas não selecionadas: ${reason}`
    );
    setFeedbackSaved(true);
  };

  if (stepNumber === 10) {
    return (
      <section aria-labelledby="step-10-heading" className="space-y-6">
        <AnalysisCountdown72h
          submittedAt={activeJourney.submittedAt || activeJourney.updatedAt}
          protocol={activeJourney.protocol}
        />

        <div className="rounded-2xl border border-[#b7dec9] bg-[var(--accent-soft)] p-6">
          <div className="flex items-start gap-3.5">
            <CheckCircle size={32} weight="fill" className="shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
            <div>
              <span className="font-mono text-xs font-semibold uppercase text-[var(--accent-primary)]">
                Etapa 10 de 12 • Envio Concluído
              </span>
              <h1
                id="step-10-heading"
                className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]"
              >
                Suas informações foram recebidas!
              </h1>
              <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
                Agora temos as informações iniciais para viabilizar sua construção, concluir a
                avaliação técnica e conectar seu projeto aos profissionais ideais.
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl bg-white p-4 sm:grid-cols-3">
            <div>
              <span className="block text-[11px] font-semibold uppercase text-[var(--ink-muted)]">
                Protocolo único
              </span>
              <span className="mt-1 block font-mono text-base font-bold text-[var(--accent-primary)]">
                {activeJourney.protocol || "Aguardando envio"}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-semibold uppercase text-[var(--ink-muted)]">
                Data de registro
              </span>
              <span className="mt-1 block text-sm font-semibold text-[var(--ink-primary)]">
                {formatDateTimeBR(activeJourney.submittedAt)}
              </span>
            </div>
            <div>
              <span className="block text-[11px] font-semibold uppercase text-[var(--ink-muted)]">
                Próxima atividade
              </span>
              <span className="mt-1 block text-sm font-semibold text-[var(--ink-primary)]">
                Avaliação Técnica (até 72h)
              </span>
            </div>
          </div>

          <div className="mt-5">
            <button
              type="button"
              onClick={() => goToStep(11)}
              className="min-h-[44px] rounded-xl bg-[var(--accent-primary)] px-6 py-2.5 text-xs font-bold uppercase text-white hover:bg-[var(--accent-hover)]"
            >
              Acompanhar Avaliação Técnica (Etapa 11)
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (stepNumber === 11) {
    const evalData = activeJourney.technicalEvaluation;
    return (
      <section aria-labelledby="step-11-heading" className="space-y-6">
        <div className="border-b border-[var(--border-subtle)] pb-5">
          <span className="font-mono text-xs font-semibold uppercase text-[var(--accent-primary)]">
            Etapa 11 de 12
          </span>
          <h1
            id="step-11-heading"
            className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--ink-primary)]"
          >
            Avaliação Técnica
          </h1>
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">
            Nossa equipe analisa separadamente as condições do imóvel (terreno) e os requisitos
            técnicos da construção (projetos e documentação).
          </p>
        </div>

        <AnalysisCountdown72h
          submittedAt={activeJourney.submittedAt || activeJourney.updatedAt}
          protocol={activeJourney.protocol}
        />

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase text-[var(--ink-muted)]">
              <MagnifyingGlass size={16} aria-hidden="true" />
              <span>Avaliação Técnica do Imóvel (Terreno)</span>
            </div>
            <p className="mt-2 text-base font-bold text-[var(--ink-primary)]">
              {TECH_EVAL_STATUS_LABELS[evalData.propertyEvalStatus]}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
              {evalData.propertyNotes ||
                "A equipe verificará localização, topografia, acessos e documentação do terreno."}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase text-[var(--ink-muted)]">
              <ClipboardText size={16} aria-hidden="true" />
              <span>Avaliação Técnica da Construção</span>
            </div>
            <p className="mt-2 text-base font-bold text-[var(--ink-primary)]">
              {TECH_EVAL_STATUS_LABELS[evalData.constructionEvalStatus]}
            </p>
            <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
              {evalData.constructionNotes ||
                "Análise de projetos arquitetônico, estrutural, estrutura financeira e cronograma."}
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (stepNumber === 12 || stepNumber === 13) {
    const chosenProposal = activeJourney.proposals.find((p) => p.selectedByClient);
    const otherProposals = activeJourney.proposals.filter((p) => !p.selectedByClient);
    const pricedAmounts = activeJourney.proposals
      .map((p) => p.amount)
      .filter((a): a is number => typeof a === "number" && a > 0);
    const lowestAmount = pricedAmounts.length > 1 ? Math.min(...pricedAmounts) : null;
    const savedReason = otherProposals.find((p) => p.declineReason)?.declineReason || "";

    return (
      <section aria-labelledby="step-12-heading" className="space-y-6">
        <div className="border-b border-[var(--border-subtle)] pb-5">
          <span className="font-mono text-xs font-semibold uppercase text-[var(--accent-primary)]">
            Etapa 12 de 12 • {chosenProposal ? "Jornada Concluída" : "Escolha da Proposta"}
          </span>
          <h1
            id="step-12-heading"
            className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--ink-primary)]"
          >
            {chosenProposal
              ? "Obrigado! Sua proposta foi escolhida."
              : "Propostas dos Parceiros"}
          </h1>
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">
            {chosenProposal
              ? "Recebemos sua escolha com sucesso. Agora nossa equipe fará a conexão direta com o parceiro selecionado — aguarde o contato do consultor responsável."
              : "Compare as propostas preparadas pelos nossos parceiros homologados, visualize os PDFs e escolha a opção ideal para avançar."}
          </p>
        </div>

        {/* Tela dedicada de encerramento (sem duplicar o card da proposta embaixo) */}
        {chosenProposal && (
          <div
            role="status"
            className="overflow-hidden rounded-2xl border border-[#182932]/15 bg-[#182932] text-white shadow-[0_16px_40px_rgba(24,41,50,0.16)]"
          >
            <div className="space-y-5 p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-[#5cd5d9]">
                    <CheckCircle size={26} weight="fill" aria-hidden="true" />
                  </span>
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5cd5d9]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#5cd5d9]">
                      Jornada concluída com sucesso
                    </span>
                    <h2 className="mt-1.5 text-xl font-medium tracking-tight text-white">
                      {chosenProposal.partnerName || `Proposta v${chosenProposal.version}`}
                    </h2>
                    <p className="mt-0.5 text-xs text-white/70">
                      Protocolo {activeJourney.protocol || "Em registro"} • Registrada em{" "}
                      {formatDateTimeBR(chosenProposal.selectedAt || new Date().toISOString())}
                    </p>
                  </div>
                </div>

                {typeof chosenProposal.amount === "number" && chosenProposal.amount > 0 && (
                  <div className="text-left sm:text-right">
                    <span className="block text-[11px] uppercase tracking-wider text-white/60">
                      Valor da proposta escolhida
                    </span>
                    <span className="mt-0.5 block font-mono text-2xl font-bold text-[#5cd5d9]">
                      {formatCurrencyBRL(chosenProposal.amount)}
                    </span>
                    {chosenProposal.executionTimeframe && (
                      <span className="text-xs text-white/75">
                        Prazo estimado: {chosenProposal.executionTimeframe}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* O que acontece agora (fluxo offline claro) */}
              <div className="grid grid-cols-1 gap-3 border-t border-white/12 pt-5 sm:grid-cols-3">
                <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <span className="font-mono text-[11px] font-bold text-[#5cd5d9]">01</span>
                  <p className="mt-1 text-xs font-semibold text-white">
                    Acionamento do parceiro
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-white/70">
                    Nossa equipe já foi notificada e encaminha seu dossiê ao parceiro escolhido em
                    até 24h úteis.
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <span className="font-mono text-[11px] font-bold text-[#5cd5d9]">02</span>
                  <p className="mt-1 text-xs font-semibold text-white">
                    Contato direto
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-white/70">
                    Aguarde o contato do consultor parceiro pelo WhatsApp ou e-mail para alinhar
                    escopo e cronograma.
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
                  <span className="font-mono text-[11px] font-bold text-[#5cd5d9]">03</span>
                  <p className="mt-1 text-xs font-semibold text-white">
                    Formalização e início
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-white/70">
                    Com tudo alinhado, a contratação é formalizada diretamente com o parceiro e sua
                    obra começa.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-3">
                  {chosenProposal.pdfDataUrl && (
                    <a
                      href={chosenProposal.pdfDataUrl}
                      download={
                        chosenProposal.pdfFileName || `proposta-v${chosenProposal.version}.pdf`
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#5cd5d9] px-4 py-2 text-xs font-bold text-[#182932] transition hover:opacity-90"
                    >
                      <FilePdf size={16} weight="bold" aria-hidden="true" />
                      Baixar PDF da proposta escolhida
                    </a>
                  )}
                </div>

                {activeJourney.proposals.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setShowAllProposals((v) => !v)}
                    className="text-xs font-medium text-white/75 underline-offset-2 hover:text-white hover:underline"
                  >
                    {showAllProposals
                      ? "Ocultar lista de propostas"
                      : "Ver todas as propostas / Alterar escolha"}
                  </button>
                )}
              </div>
            </div>

            {otherProposals.length > 0 && (
              <div className="border-t border-white/12 bg-white/5 px-6 py-4">
                <p className="text-xs font-medium text-white/90">
                  Opcional: o que mais pesou na sua decisão em relação às outras propostas?
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {DECLINE_REASONS.map((reason) => {
                    const active = savedReason === reason;
                    return (
                      <button
                        key={reason}
                        type="button"
                        onClick={() => handleSetDeclineReason(reason)}
                        className={`rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                          active
                            ? "border-[#5cd5d9] bg-[#5cd5d9] text-[#182932]"
                            : "border-white/20 bg-white/5 text-white/80 hover:border-white/40 hover:text-white"
                        }`}
                      >
                        {reason}
                      </button>
                    );
                  })}
                </div>
                {feedbackSaved && (
                  <p className="mt-2 text-[11px] text-[#5cd5d9]">
                    Obrigado! Seu feedback foi registrado para aprimorar nossa curadoria.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {activeJourney.proposals.length === 0 ? (
          <AnalysisCountdown72h
            submittedAt={activeJourney.submittedAt || activeJourney.updatedAt}
            protocol={activeJourney.protocol}
          />
        ) : (!chosenProposal || showAllProposals) ? (
          <div className="space-y-5">
            {activeJourney.proposals.length >= 2 && (
              <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-white">
                <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-5 py-3">
                  <p className="text-xs font-bold text-[var(--ink-primary)]">
                    Matriz comparativa das propostas ({activeJourney.proposals.length} opções)
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-[var(--ink-muted)]">
                        <th className="px-4 py-2.5">Parceiro</th>
                        <th className="px-3 py-2.5">Valor</th>
                        <th className="px-3 py-2.5">Prazo estimado</th>
                        <th className="px-3 py-2.5">Status</th>
                        <th className="px-4 py-2.5 text-right">Seleção</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {activeJourney.proposals.map((prop) => {
                        const partnerLabel = prop.partnerName || `Proposta v${prop.version}`;
                        const isSelected = Boolean(prop.selectedByClient);
                        const isLowest = lowestAmount !== null && prop.amount === lowestAmount;
                        return (
                          <tr
                            key={prop.id}
                            className={isSelected ? "bg-[#f2f9fa]" : "hover:bg-slate-50/70"}
                          >
                            <td className="px-4 py-3 font-semibold text-[var(--ink-primary)]">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span>{partnerLabel}</span>
                                {isLowest && (
                                  <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                                    Menor valor
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-3 font-mono font-bold text-[var(--ink-primary)]">
                              {formatProposalValue(prop.amount)}
                            </td>
                            <td className="px-3 py-3 text-[var(--ink-secondary)]">
                              {prop.executionTimeframe || "Conforme PDF"}
                            </td>
                            <td className="px-3 py-3">
                              <span className="rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-primary)]">
                                {PROPOSAL_STATUS_LABELS[prop.status]}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => handleSelectProposal(prop.id, partnerLabel)}
                                className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
                                  isSelected
                                    ? "bg-emerald-600 text-white"
                                    : "bg-[#182932] text-white hover:bg-[#101d24]"
                                }`}
                              >
                                {isSelected ? "Escolhida" : "Escolher"}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="space-y-4">
              {activeJourney.proposals.map((prop) => {
                const partnerLabel = prop.partnerName || `Proposta v${prop.version}`;
                const isSelected = Boolean(prop.selectedByClient);
                const isLowest = lowestAmount !== null && prop.amount === lowestAmount;
                return (
                  <div
                    key={prop.id}
                    className={`flex flex-col justify-between gap-4 rounded-2xl border-2 p-5 transition-all sm:flex-row sm:items-center ${
                      isSelected
                        ? "border-[#182932] bg-[#f4fafb] shadow-sm"
                        : "border-[var(--border-subtle)] bg-white hover:border-[#182932]/30"
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[#182932] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#5cd5d9]">
                          Opção #{prop.version}
                        </span>
                        <span className="text-sm font-bold text-[var(--ink-primary)]">
                          {partnerLabel}
                        </span>
                        {isLowest && (
                          <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                            Menor valor
                          </span>
                        )}
                        {isSelected && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                            <CheckCircle size={12} weight="fill" aria-hidden="true" />
                            Selecionada
                          </span>
                        )}
                      </div>
                      <p className="text-xl font-bold text-[var(--ink-primary)]">
                        {formatProposalValue(prop.amount)}
                      </p>
                      <p className="text-xs text-[var(--ink-secondary)]">
                        {prop.executionTimeframe ? `Prazo: ${prop.executionTimeframe} • ` : ""}
                        Publicada em {formatDateBR(prop.proposalDate)}
                      </p>
                      {prop.notes && (
                        <p className="pt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {prop.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {prop.pdfDataUrl && (
                        <a
                          href={prop.pdfDataUrl}
                          download={prop.pdfFileName || `proposta-v${prop.version}.pdf`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-white px-4 py-2 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[#182932]"
                        >
                          <FilePdf size={17} weight="bold" aria-hidden="true" />
                          Ver PDF
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => handleSelectProposal(prop.id, partnerLabel)}
                        className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                          isSelected
                            ? "bg-emerald-600 text-white"
                            : "bg-[#182932] text-white hover:bg-[#101d24]"
                        }`}
                      >
                        <CheckCircle
                          size={16}
                          weight={isSelected ? "fill" : "bold"}
                          aria-hidden="true"
                        />
                        <span>{isSelected ? "Proposta escolhida" : "Escolher esta proposta"}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {chosenProposal && (
          <p className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Nota de escopo: a Novo Lar conduz a organização, curadoria e conexão com o parceiro
            escolhido. A contratação e a execução física da obra são formalizadas diretamente entre
            o cliente e o parceiro selecionado.
          </p>
        )}
      </section>
    );
  }

  // Etapa 13 — Contratação
  const contracted = activeJourney.contract.status === "contratado";
  return (
    <section aria-labelledby="step-13-heading" className="space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <span className="text-xs font-medium text-[var(--ink-muted)]">
          Etapa 13 de 13
        </span>
        <h1
          id="step-13-heading"
          className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--ink-primary)]"
        >
          Conexão com Construtores e Contratação
        </h1>
      </div>

      <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase text-[var(--ink-muted)]">
          <Handshake size={17} aria-hidden="true" />
          <span>Status da contratação</span>
        </div>
        <p className="mt-2 text-xl font-bold text-[var(--ink-primary)]">
          {CONTRACT_STATUS_LABELS[activeJourney.contract.status]}
        </p>
        {activeJourney.contract.notes && (
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">
            {activeJourney.contract.notes}
          </p>
        )}
      </div>

      <DestinationHouseIllustration contracted={contracted} />

      <p className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
        Nota de escopo: a plataforma é responsável pela organização e condução das etapas de
        viabilização até a conexão com os construtores. A execução da obra e a entrega da casa são
        de responsabilidade direta do construtor contratado.
      </p>
    </section>
  );
}
