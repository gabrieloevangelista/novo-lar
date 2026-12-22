"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle,
  FilePdf,
  Plus,
  ShieldWarning,
  Trash,
  WarningOctagon,
  X,
} from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import {
  CAPITAL_COMMISSION_NOTICE,
  CAPITAL_COMMISSION_NOTICE_NEEDS_OWNER_CONFIRMATION,
  CAPITAL_OPTIONS,
  CAPITAL_REFERENCE_REVIEWED_AT,
  CAPITAL_SCREENING,
} from "@/data/capital-options";
import { CAPITAL_ANSWER_PREFIX, CAPITAL_INTERESTS_KEY, parseInterestIds } from "@/lib/capitalRecommendation";
import { JourneyMap } from "@/components/JourneyMap";
import {
  FINANCIAL_MODALITY_LABELS,
  FINANCIAL_STATUS_LABELS,
  PROPOSAL_STATUS_LABELS,
  TECH_EVAL_STATUS_LABELS,
} from "@/lib/seedData";
import { formatCurrencyBRL, formatDateBR, formatDateTimeBR, readFileAsDataUrl } from "@/lib/integrations";
import { computeLeadScore, type LeadScoreTier } from "@/lib/leads";
import type {
  FinancialModality,
  FinancialStatus,
  ProposalStatus,
  TechnicalEvalStatus,
} from "@/types/platform";

const OWNERSHIP_LABELS = {
  JA_POSSUI: "Já possui terreno",
  INTERESSE_CATALOGO: "Interesse no catálogo",
  EM_BUSCA_DE_TERRENO: "Em busca de terreno",
} as const;

export function AdminLeadsTab() {
  const {
    journeys,
    developments,
    purchaseInterests,
    updateJourneyById,
    deleteJourneyById,
    adminSession,
  } = usePlatform();

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [regionFilter, setRegionFilter] = useState("");
  const [modalityFilter, setModalityFilter] = useState<FinancialModality | "all">("all");
  const [stepFilter, setStepFilter] = useState("all");
  const [devFilter, setDevFilter] = useState("all");
  const [scoreFilter, setScoreFilter] = useState<LeadScoreTier | "all">("all");

  // Modal de confirmação sensível (LGPD) para exclusão permanente da ficha
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleteConfirmChecked, setDeleteConfirmChecked] = useState(false);

  // Formulário de nova proposta comercial (Etapa 12 — múltiplos parceiros)
  const [propPartnerName, setPropPartnerName] = useState("");
  const [propTimeframe, setPropTimeframe] = useState("");
  const [propAmount, setPropAmount] = useState("");
  const [propStatus, setPropStatus] = useState<ProposalStatus>("disponivel");
  const [propNotes, setPropNotes] = useState("");
  const [propPdf, setPropPdf] = useState<{ name: string; dataUrl: string } | null>(null);

  const filteredJourneys = useMemo(() => {
    return journeys
      .filter((j) => {
        if (modalityFilter !== "all" && j.financial.modality !== modalityFilter) return false;
        if (stepFilter !== "all" && j.currentStep !== Number(stepFilter)) return false;
        if (scoreFilter !== "all" && computeLeadScore(j).tier !== scoreFilter) return false;
        if (regionFilter.trim()) {
          const q = regionFilter.trim().toLowerCase();
          const cityMatch =
            j.land.city.toLowerCase().includes(q) ||
            j.land.preferredRegion.toLowerCase().includes(q);
          if (!cityMatch) return false;
        }
        if (devFilter !== "all") {
          const hasInterest = purchaseInterests.some(
            (i) => i.journeyId === j.id && i.developmentId === devFilter
          );
          if (!hasInterest) return false;
        }
        return true;
      })
      .sort((a, b) => computeLeadScore(b).score - computeLeadScore(a).score);
  }, [journeys, modalityFilter, stepFilter, scoreFilter, regionFilter, devFilter, purchaseInterests]);

  const selectedLead = selectedLeadId
    ? journeys.find((j) => j.id === selectedLeadId) || null
    : null;

  const handleUploadProposalPdf = async (file: File | undefined) => {
    if (!file) return;
    const dataUrl = await readFileAsDataUrl(file);
    setPropPdf({ name: file.name, dataUrl });
  };

  const handleAddProposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead) return;
    const nextVersion = selectedLead.proposals.length + 1;
    const partnerLabel = propPartnerName.trim() || `Parceiro Homologado #${nextVersion}`;
    updateJourneyById(
      selectedLead.id,
      (prev) => ({
        ...prev,
        currentStep: Math.max(prev.currentStep, 12),
        proposals: [
          {
            id: `prop-${Date.now()}`,
            version: nextVersion,
            partnerName: partnerLabel,
            executionTimeframe: propTimeframe.trim() || undefined,
            status: propStatus,
            amount: propAmount ? Number(propAmount) : null,
            responsible: adminSession?.name || "Equipe Comercial",
            notes: propNotes,
            pdfFileName: propPdf?.name,
            pdfDataUrl: propPdf?.dataUrl,
            proposalDate: new Date().toISOString().slice(0, 10),
            selectedByClient: false,
            selectedAt: null,
            createdAt: new Date().toISOString(),
          },
          ...prev.proposals,
        ],
      }),
      `Publicou proposta comercial v${nextVersion} (${partnerLabel}: ${PROPOSAL_STATUS_LABELS[propStatus]})`
    );
    setPropPartnerName("");
    setPropTimeframe("");
    setPropAmount("");
    setPropNotes("");
    setPropPdf(null);
  };

  const handleDeleteProposal = (proposalId: string, label: string) => {
    if (!selectedLead) return;
    updateJourneyById(
      selectedLead.id,
      (prev) => ({
        ...prev,
        proposals: prev.proposals.filter((p) => p.id !== proposalId),
      }),
      `Excluiu proposta comercial (${label})`
    );
  };

  if (selectedLead) {
    const leadScore = computeLeadScore(selectedLead);
    const leadInterests = purchaseInterests.filter((i) => i.journeyId === selectedLead.id);
    const viewedDevs = developments.filter((d) =>
      selectedLead.land.viewedDevelopmentIds.includes(d.id)
    );

    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setSelectedLeadId(null)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          Voltar à lista de leads
        </button>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Mapa de Jornada em Modo Administrativo */}
          <div className="lg:col-span-4">
            <JourneyMap
              journey={selectedLead}
              adminOverrideNavigation
              onSelectStep={(step) =>
                updateJourneyById(selectedLead.id, (prev) => ({ ...prev, currentStep: step }))
              }
            />
          </div>

          {/* Ficha Individual Completa */}
          <div className="space-y-5 lg:col-span-8">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold text-[var(--ink-primary)]">
                      {selectedLead.client.fullName || "Lead sem nome"}
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-bold ${leadScore.badgeClass}`}
                    >
                      <span className={`h-2 w-2 rounded-full ${leadScore.barClass}`} />
                      {leadScore.score} pts • {leadScore.label}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                    {selectedLead.client.email} • {selectedLead.client.whatsapp}
                    {selectedLead.client.document ? ` • ${selectedLead.client.document}` : ""}
                    {selectedLead.client.profession
                      ? ` • Profissão: ${selectedLead.client.profession}`
                      : ""}
                    {selectedLead.client.familyIncome
                      ? ` • Renda: ${selectedLead.client.familyIncome}`
                      : ""}
                    {selectedLead.client.constructionPurpose
                      ? ` • Objetivo: ${
                          selectedLead.client.constructionPurpose === "morar"
                            ? "Morar"
                            : "Investir"
                        }`
                      : ""}
                  </p>
                </div>
                <span className="font-mono text-xs font-bold text-[var(--accent-primary)]">
                  {selectedLead.protocol || "Sem protocolo ainda"}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
                <div>
                  <p className="font-bold text-[var(--ink-primary)]">Estrutura Financeira (Cliente vs Análise)</p>
                  <p className="mt-1 text-[var(--ink-secondary)]">
                    Modalidade:{" "}
                    {selectedLead.financial.modality
                      ? FINANCIAL_MODALITY_LABELS[selectedLead.financial.modality]
                      : "Não informada"}
                  </p>
                  <div className="mt-2">
                    <label className="mb-1 block text-[11px] font-semibold">
                      Status financeiro (validação da equipe):
                    </label>
                    <select
                      value={selectedLead.financial.status}
                      onChange={(e) =>
                        updateJourneyById(
                          selectedLead.id,
                          (prev) => ({
                            ...prev,
                            financial: {
                              ...prev.financial,
                              status: e.target.value as FinancialStatus,
                            },
                          }),
                          `Atualizou status financeiro para ${e.target.value}`
                        )
                      }
                      className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-2.5 py-1.5 text-xs"
                    >
                      {Object.entries(FINANCIAL_STATUS_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mt-3 rounded-lg bg-[var(--surface-canvas)] p-2.5">
                    <p className="font-bold text-[var(--ink-primary)]">Capitalização da obra</p>
                    {(() => {
                      const ans = selectedLead.financial.answers || {};
                      const interests = parseInterestIds(ans[CAPITAL_INTERESTS_KEY]);
                      const screened = CAPITAL_SCREENING.filter(
                        (q) => ans[`${CAPITAL_ANSWER_PREFIX}${q.key}`]
                      );
                      if (screened.length === 0 && interests.length === 0) {
                        return (
                          <p className="mt-1 text-[var(--ink-muted)]">Ainda não respondeu à etapa.</p>
                        );
                      }
                      return (
                        <>
                          <ul className="mt-1 space-y-0.5 text-[var(--ink-secondary)]">
                            {screened.map((q) => {
                              const value = String(ans[`${CAPITAL_ANSWER_PREFIX}${q.key}`]);
                              const label = q.options.find((o) => o.value === value)?.label || value;
                              return (
                                <li key={q.key}>
                                  {q.label} <strong>{label}</strong>
                                </li>
                              );
                            })}
                          </ul>
                          <p className="mt-1.5 font-semibold">Opções de interesse:</p>
                          <p className="text-[var(--ink-secondary)]">
                            {interests.length > 0
                              ? interests
                                  .map((id) => CAPITAL_OPTIONS.find((o) => o.id === id)?.title || id)
                                  .join("; ")
                              : "Nenhuma marcada"}
                          </p>
                        </>
                      );
                    })()}
                    <p className="mt-2 text-[11px] text-[var(--ink-muted)]">
                      Números de referência revisados em{" "}
                      {CAPITAL_REFERENCE_REVIEWED_AT.split("-").reverse().join("/")}. Revisar
                      periodicamente em src/data/capital-options.ts.
                      {CAPITAL_COMMISSION_NOTICE_NEEDS_OWNER_CONFIRMATION
                        ? ` Texto de comissão a confirmar antes de publicar: "${CAPITAL_COMMISSION_NOTICE}"`
                        : ""}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="font-bold text-[var(--ink-primary)]">Terreno e Histórico Imobiliário</p>
                  <p className="mt-1 text-[var(--ink-secondary)]">
                    Situação:{" "}
                    {selectedLead.land.ownershipStatus
                      ? OWNERSHIP_LABELS[selectedLead.land.ownershipStatus]
                      : "Não definida"}
                  </p>
                  {selectedLead.land.city && (
                    <p className="text-[var(--ink-secondary)]">
                      Cidade: {selectedLead.land.city}/{selectedLead.land.state}
                    </p>
                  )}
                  <p className="mt-1 text-[var(--ink-secondary)]">
                    Empreendimentos visualizados:{" "}
                    {viewedDevs.length > 0 ? viewedDevs.map((d) => d.name).join(", ") : "Nenhum"}
                  </p>
                  <p className="text-[var(--ink-secondary)]">
                    Solicitações de compra: {leadInterests.length}
                  </p>
                </div>
              </div>
            </div>

            {/* Etapa 11: Avaliação Técnica (Imóvel vs Construção) */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-5 space-y-4">
              <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                Etapa 11 • Avaliação Técnica (Equipe)
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Avaliação técnica do imóvel (terreno)
                  </label>
                  <select
                    value={selectedLead.technicalEvaluation.propertyEvalStatus}
                    onChange={(e) =>
                      updateJourneyById(
                        selectedLead.id,
                        (prev) => ({
                          ...prev,
                          technicalEvaluation: {
                            ...prev.technicalEvaluation,
                            propertyEvalStatus: e.target.value as TechnicalEvalStatus,
                            updatedAt: new Date().toISOString(),
                          },
                        }),
                        `Atualizou avaliação do imóvel: ${e.target.value}`
                      )
                    }
                    className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2 text-xs"
                  >
                    {Object.entries(TECH_EVAL_STATUS_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={2}
                    value={selectedLead.technicalEvaluation.propertyNotes}
                    onChange={(e) =>
                      updateJourneyById(selectedLead.id, (prev) => ({
                        ...prev,
                        technicalEvaluation: {
                          ...prev.technicalEvaluation,
                          propertyNotes: e.target.value,
                        },
                      }))
                    }
                    placeholder="Parecer técnico do terreno..."
                    className="mt-2 w-full rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Avaliação técnica da construção
                  </label>
                  <select
                    value={selectedLead.technicalEvaluation.constructionEvalStatus}
                    onChange={(e) =>
                      updateJourneyById(
                        selectedLead.id,
                        (prev) => ({
                          ...prev,
                          technicalEvaluation: {
                            ...prev.technicalEvaluation,
                            constructionEvalStatus: e.target.value as TechnicalEvalStatus,
                            updatedAt: new Date().toISOString(),
                          },
                        }),
                        `Atualizou avaliação da construção: ${e.target.value}`
                      )
                    }
                    className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2 text-xs"
                  >
                    {Object.entries(TECH_EVAL_STATUS_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                  <textarea
                    rows={2}
                    value={selectedLead.technicalEvaluation.constructionNotes}
                    onChange={(e) =>
                      updateJourneyById(selectedLead.id, (prev) => ({
                        ...prev,
                        technicalEvaluation: {
                          ...prev.technicalEvaluation,
                          constructionNotes: e.target.value,
                        },
                      }))
                    }
                    placeholder="Parecer técnico dos projetos e obra..."
                    className="mt-2 w-full rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </div>

            {/* Etapa 12: Propostas Comerciais de Parceiros (Upload PDF, escolha do cliente e exclusão) */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-5 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                  Etapa 12 • Propostas Comerciais de Parceiros
                </h3>
                <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                  Envie uma ou mais propostas de parceiros para o cliente comparar e escolher. Após
                  a escolha, acione o parceiro selecionado para dar andamento.
                </p>
              </div>
              <form onSubmit={handleAddProposal} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  value={propPartnerName}
                  onChange={(e) => setPropPartnerName(e.target.value)}
                  placeholder="Parceiro / Construtora (ex: Construtora A)"
                  className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
                />
                <input
                  type="text"
                  value={propTimeframe}
                  onChange={(e) => setPropTimeframe(e.target.value)}
                  placeholder="Prazo estimado (ex: 12 meses)"
                  className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
                />
                <input
                  type="number"
                  min={0}
                  value={propAmount}
                  onChange={(e) => setPropAmount(e.target.value)}
                  placeholder="Valor da proposta (R$)"
                  className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
                />
                <select
                  value={propStatus}
                  onChange={(e) => setPropStatus(e.target.value as ProposalStatus)}
                  className="rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2 text-xs"
                >
                  {Object.entries(PROPOSAL_STATUS_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
                <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 py-2 text-xs font-semibold">
                  <FilePdf size={15} aria-hidden="true" />
                  <span className="truncate">{propPdf ? propPdf.name : "Anexar PDF"}</span>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => void handleUploadProposalPdf(e.target.files?.[0])}
                    className="sr-only"
                  />
                </label>
                <button
                  type="submit"
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--accent-hover)]"
                >
                  <Plus size={14} weight="bold" aria-hidden="true" />
                  Publicar Proposta
                </button>
                <input
                  type="text"
                  value={propNotes}
                  onChange={(e) => setPropNotes(e.target.value)}
                  placeholder="Condições, prazo de obra ou observações desta proposta..."
                  className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs sm:col-span-3"
                />
              </form>

              {selectedLead.proposals.length > 0 && (
                <ul className="divide-y divide-[var(--border-subtle)] text-xs">
                  {selectedLead.proposals.map((p) => {
                    const label = p.partnerName || `Proposta v${p.version}`;
                    return (
                      <li
                        key={p.id}
                        className={`flex flex-wrap items-center justify-between gap-3 py-3 ${
                          p.selectedByClient ? "rounded-lg bg-emerald-50/70 px-3" : ""
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <strong className="text-[var(--ink-primary)]">
                              v{p.version} • {label}
                            </strong>
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                              {PROPOSAL_STATUS_LABELS[p.status]}
                            </span>
                            {p.selectedByClient && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                                <CheckCircle size={12} weight="fill" aria-hidden="true" />
                                ESCOLHIDA PELO CLIENTE
                                {p.selectedAt ? ` (${formatDateTimeBR(p.selectedAt)})` : ""}
                              </span>
                            )}
                          </div>
                          <p className="text-[var(--ink-secondary)]">
                            {formatCurrencyBRL(p.amount)}
                            {p.executionTimeframe ? ` • Prazo: ${p.executionTimeframe}` : ""} •{" "}
                            {formatDateBR(p.proposalDate)}
                            {p.pdfFileName ? ` • PDF: ${p.pdfFileName}` : ""}
                          </p>
                          {p.notes && (
                            <p className="text-[11px] text-[var(--ink-muted)]">{p.notes}</p>
                          )}
                          {p.declineReason && !p.selectedByClient && (
                            <p className="text-[11px] font-medium text-amber-800">
                              Motivo de não escolha: {p.declineReason}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteProposal(p.id, `v${p.version} - ${label}`)}
                          title="Excluir proposta"
                          aria-label={`Excluir proposta ${label}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-red-700 transition hover:bg-red-50"
                        >
                          <Trash size={14} aria-hidden="true" />
                          <span>Excluir</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Histórico de Atividades */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-5">
              <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                Histórico de Atividades
              </h3>
              <ul className="mt-3 max-h-56 space-y-2 overflow-y-auto text-xs">
                {selectedLead.activityLogs.map((log) => (
                  <li
                    key={log.id}
                    className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-2"
                  >
                    <span>
                      <strong className="uppercase text-[10px] text-[var(--accent-primary)]">
                        [{log.actorType}]
                      </strong>{" "}
                      {log.action}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-[var(--ink-muted)]">
                      {formatDateTimeBR(log.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Zona Sensível: Exclusão Permanente (LGPD) */}
            <div className="rounded-xl border border-red-200 bg-red-50/40 p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-red-800">
                    <ShieldWarning size={18} weight="fill" aria-hidden="true" />
                    <h3 className="text-sm font-bold">
                      Zona Sensível (LGPD) • Exclusão Permanente
                    </h3>
                  </div>
                  <p className="text-xs leading-relaxed text-red-900/80">
                    Apague definitivamente esta ficha, os dados pessoais, propostas e histórico do
                    cliente. Use em solicitações formais da LGPD ou descarte definitivo. Esta ação
                    não pode ser desfeita.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setDeleteConfirmText("");
                    setDeleteConfirmChecked(false);
                    setDeleteModalOpen(true);
                  }}
                  className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-2 text-xs font-bold text-red-700 transition hover:bg-red-600 hover:text-white"
                >
                  <Trash size={15} weight="bold" aria-hidden="true" />
                  <span>Apagar ficha</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Modal de confirmação rigorosa para exclusão de ficha (LGPD) */}
        {deleteModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="lgpd-delete-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          >
            <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-red-200 bg-white shadow-2xl">
              <div className="flex items-start justify-between gap-3 border-b border-red-100 bg-red-50 px-6 py-4">
                <div className="flex items-center gap-2.5 text-red-800">
                  <WarningOctagon size={24} weight="fill" className="shrink-0" aria-hidden="true" />
                  <div>
                    <h3 id="lgpd-delete-title" className="text-base font-bold">
                      Confirmar exclusão permanente da ficha
                    </h3>
                    <p className="text-xs text-red-700">
                      Ação irreversível de eliminação de dados (LGPD)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(false)}
                  aria-label="Fechar janela de confirmação"
                  className="rounded-lg p-1 text-red-700 hover:bg-red-100"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-4 px-6 py-5 text-xs text-[var(--ink-secondary)]">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3.5 space-y-1">
                  <p className="font-bold text-[var(--ink-primary)]">
                    {selectedLead.client.fullName || "Cliente sem nome"}
                  </p>
                  <p>
                    Protocolo:{" "}
                    <span className="font-mono font-semibold text-[var(--ink-primary)]">
                      {selectedLead.protocol || selectedLead.id}
                    </span>
                  </p>
                  {selectedLead.client.email && <p>E-mail: {selectedLead.client.email}</p>}
                </div>

                <p className="leading-relaxed">
                  Todos os dados desta ficha, incluindo informações pessoais, terreno, preferências,
                  propostas comerciais e registros vinculados no banco de dados, serão removidos
                  definitivamente sem possibilidade de recuperação.
                </p>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/50 p-3 text-red-900">
                  <input
                    type="checkbox"
                    checked={deleteConfirmChecked}
                    onChange={(e) => setDeleteConfirmChecked(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-red-600"
                  />
                  <span className="text-xs font-medium leading-snug">
                    Estou ciente de que esta exclusão é permanente e irreversível, atendendo a
                    exclusão por LGPD ou remoção definitiva autorizada.
                  </span>
                </label>

                <div>
                  <label
                    htmlFor="lgpd-confirm-input"
                    className="mb-1.5 block text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    Para confirmar, digite{" "}
                    <span className="rounded bg-red-100 px-1.5 py-0.5 font-mono font-bold text-red-800">
                      EXCLUIR
                    </span>{" "}
                    no campo abaixo:
                  </label>
                  <input
                    id="lgpd-confirm-input"
                    type="text"
                    autoComplete="off"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder="Digite EXCLUIR"
                    className="min-h-[42px] w-full rounded-xl border border-[var(--border-strong)] px-3.5 py-2 font-mono text-sm uppercase tracking-wider text-[var(--ink-primary)] outline-none focus:border-red-600"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-6 py-4">
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(false)}
                  className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[var(--border-strong)] bg-white px-4 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:border-[#182932]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={
                    !deleteConfirmChecked || deleteConfirmText.trim().toUpperCase() !== "EXCLUIR"
                  }
                  onClick={() => {
                    const idToRemove = selectedLead.id;
                    setDeleteModalOpen(false);
                    setSelectedLeadId(null);
                    deleteJourneyById(idToRemove);
                  }}
                  className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl bg-red-600 px-5 py-2 text-xs font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash size={15} weight="bold" aria-hidden="true" />
                  <span>Confirmar exclusão definitiva</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Filtros (incluindo qualificação por pontuação) */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-white p-4 sm:grid-cols-2 lg:grid-cols-5">
        <select
          aria-label="Filtrar por pontuação do lead"
          value={scoreFilter}
          onChange={(e) => setScoreFilter(e.target.value as LeadScoreTier | "all")}
          className="rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2 text-xs font-medium"
        >
          <option value="all">Todas as pontuações</option>
          <option value="quente">Quente (75 a 100 pts)</option>
          <option value="morno">Morno (50 a 74 pts)</option>
          <option value="aquecimento">Aquecimento (25 a 49 pts)</option>
          <option value="frio">Frio (0 a 24 pts)</option>
        </select>
        <input
          type="text"
          value={regionFilter}
          onChange={(e) => setRegionFilter(e.target.value)}
          placeholder="Filtrar por cidade ou região..."
          className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
        />
        <select
          aria-label="Filtrar por modalidade financeira"
          value={modalityFilter}
          onChange={(e) => setModalityFilter(e.target.value as FinancialModality | "all")}
          className="rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2 text-xs"
        >
          <option value="all">Todas modalidades financeiras</option>
          {Object.entries(FINANCIAL_MODALITY_LABELS).map(([k, lbl]) => (
            <option key={k} value={k}>
              {lbl}
            </option>
          ))}
        </select>
        <select
          aria-label="Filtrar por empreendimento"
          value={devFilter}
          onChange={(e) => setDevFilter(e.target.value)}
          className="rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2 text-xs"
        >
          <option value="all">Todos empreendimentos</option>
          {developments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Filtrar por etapa"
          value={stepFilter}
          onChange={(e) => setStepFilter(e.target.value)}
          className="rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2 text-xs"
        >
          <option value="all">Todas as etapas (01-12)</option>
          {Array.from({ length: 12 }, (_, idx) => idx + 1).map((n) => (
            <option key={n} value={n}>
              Etapa {String(n).padStart(2, "0")}
            </option>
          ))}
        </select>
      </div>

      {/* Tabela de Leads */}
      <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-white">
        <table className="w-full min-w-[960px] text-left text-xs">
          <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--ink-muted)]">
            <tr>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-3 py-3">Pontuação</th>
              <th className="px-3 py-3">Modalidade</th>
              <th className="px-3 py-3">Terreno</th>
              <th className="px-3 py-3">Cidade / Região</th>
              <th className="px-3 py-3">Orçamento Terreno</th>
              <th className="px-3 py-3">Projeto</th>
              <th className="px-3 py-3">Início Previsto</th>
              <th className="px-3 py-3">Etapa</th>
              <th className="px-3 py-3">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {filteredJourneys.map((j) => {
              const scoreInfo = computeLeadScore(j);
              return (
                <tr key={j.id} className="hover:bg-[var(--surface-canvas)]">
                  <td className="px-4 py-3">
                    <p className="font-bold text-[var(--ink-primary)]">
                      {j.client.fullName || "Em preenchimento"}
                    </p>
                    <p className="text-[11px] text-[var(--ink-muted)]">
                      {j.client.whatsapp || j.client.email || "Sem contato"}
                      {j.client.profession ? ` • ${j.client.profession}` : ""}
                    </p>
                  </td>
                  <td className="px-3 py-3">
                    <div className="space-y-1">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[11px] font-bold ${scoreInfo.badgeClass}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${scoreInfo.barClass}`} />
                        {scoreInfo.score} pts • {scoreInfo.label}
                      </span>
                      <div className="h-1 w-24 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${scoreInfo.barClass}`}
                          style={{ width: `${scoreInfo.score}%` }}
                        />
                      </div>
                    </div>
                  </td>
                <td className="px-3 py-3">
                  {j.financial.modality ? FINANCIAL_MODALITY_LABELS[j.financial.modality] : "Não informado"}
                </td>
                <td className="px-3 py-3">
                  {j.land.ownershipStatus ? OWNERSHIP_LABELS[j.land.ownershipStatus] : "Não informado"}
                </td>
                <td className="px-3 py-3">{j.land.city || j.land.preferredRegion || "Não informado"}</td>
                <td className="px-3 py-3">
                  {j.land.maxBudget ? formatCurrencyBRL(j.land.maxBudget) : "Não informado"}
                </td>
                <td className="px-3 py-3">
                  {j.projects.hasProject === true
                    ? `${j.projects.files.length} arq.`
                    : j.projects.hasProject === false
                      ? "Sem projeto"
                      : "Não informado"}
                </td>
                <td className="px-3 py-3">{formatDateBR(j.schedulePlan.desiredStartDate)}</td>
                <td className="px-3 py-3 font-mono font-bold">
                  {String(Math.min(12, j.currentStep)).padStart(2, "0")}/12
                </td>
                  <td className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => setSelectedLeadId(j.id)}
                      className="rounded-lg bg-[var(--accent-soft)] px-3 py-1.5 font-semibold text-[var(--accent-primary)] hover:bg-[#d6ebdf]"
                    >
                      Abrir ficha
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
