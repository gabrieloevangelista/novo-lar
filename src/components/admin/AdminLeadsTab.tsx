"use client";

import React, { useMemo, useState } from "react";
import { ArrowLeft, FilePdf, Plus } from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import { JourneyMap } from "@/components/JourneyMap";
import {
  CONTRACT_STATUS_LABELS,
  FINANCIAL_MODALITY_LABELS,
  FINANCIAL_STATUS_LABELS,
  PROPOSAL_STATUS_LABELS,
  TECH_EVAL_STATUS_LABELS,
} from "@/lib/seedData";
import { formatCurrencyBRL, formatDateBR, formatDateTimeBR, readFileAsDataUrl } from "@/lib/integrations";
import type {
  ContractStatus,
  FinancialModality,
  FinancialStatus,
  ProposalStatus,
  TechnicalEvalStatus,
} from "@/types/platform";

export function AdminLeadsTab() {
  const {
    journeys,
    developments,
    purchaseInterests,
    updateJourneyById,
    adminSession,
  } = usePlatform();

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [regionFilter, setRegionFilter] = useState("");
  const [modalityFilter, setModalityFilter] = useState<FinancialModality | "all">("all");
  const [stepFilter, setStepFilter] = useState("all");
  const [devFilter, setDevFilter] = useState("all");

  // Formulário de nova proposta comercial (Etapa 12)
  const [propAmount, setPropAmount] = useState("");
  const [propStatus, setPropStatus] = useState<ProposalStatus>("disponivel");
  const [propNotes, setPropNotes] = useState("");
  const [propPdf, setPropPdf] = useState<{ name: string; dataUrl: string } | null>(null);

  const filteredJourneys = useMemo(() => {
    return journeys.filter((j) => {
      if (modalityFilter !== "all" && j.financial.modality !== modalityFilter) return false;
      if (stepFilter !== "all" && j.currentStep !== Number(stepFilter)) return false;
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
    });
  }, [journeys, modalityFilter, stepFilter, regionFilter, devFilter, purchaseInterests]);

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
    updateJourneyById(
      selectedLead.id,
      (prev) => ({
        ...prev,
        currentStep: Math.max(prev.currentStep, 12),
        proposals: [
          {
            id: `prop-${Date.now()}`,
            version: nextVersion,
            status: propStatus,
            amount: propAmount ? Number(propAmount) : null,
            responsible: adminSession?.name || "Equipe Comercial",
            notes: propNotes,
            pdfFileName: propPdf?.name,
            pdfDataUrl: propPdf?.dataUrl,
            proposalDate: new Date().toISOString().slice(0, 10),
            createdAt: new Date().toISOString(),
          },
          ...prev.proposals,
        ],
      }),
      `Publicou proposta comercial v${nextVersion} (${PROPOSAL_STATUS_LABELS[propStatus]})`
    );
    setPropAmount("");
    setPropNotes("");
    setPropPdf(null);
  };

  if (selectedLead) {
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
                  <h2 className="text-lg font-bold text-[var(--ink-primary)]">
                    {selectedLead.client.fullName || "Lead sem nome"}
                  </h2>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    {selectedLead.client.email} • {selectedLead.client.whatsapp}
                    {selectedLead.client.document ? ` • ${selectedLead.client.document}` : ""}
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
                </div>

                <div>
                  <p className="font-bold text-[var(--ink-primary)]">Terreno e Histórico Imobiliário</p>
                  <p className="mt-1 text-[var(--ink-secondary)]">
                    Situação: {selectedLead.land.ownershipStatus || "Não definida"}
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

            {/* Etapa 12: Proposta Comercial (Upload PDF e versionamento) */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-5 space-y-4">
              <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                Etapa 12 • Proposta Comercial
              </h3>
              <form onSubmit={handleAddProposal} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
                <label className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 py-2 text-xs font-semibold">
                  <FilePdf size={15} aria-hidden="true" />
                  <span className="truncate">{propPdf ? propPdf.name : "Anexar PDF"}</span>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => void handleUploadProposalPdf(e.target.files?.[0])}
                    className="sr-only"
                  />
                </label>
                <input
                  type="text"
                  value={propNotes}
                  onChange={(e) => setPropNotes(e.target.value)}
                  placeholder="Observações da versão da proposta..."
                  className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs sm:col-span-2"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold text-white"
                >
                  <Plus size={14} weight="bold" aria-hidden="true" />
                  Publicar Proposta
                </button>
              </form>

              {selectedLead.proposals.length > 0 && (
                <ul className="divide-y divide-[var(--border-subtle)] text-xs">
                  {selectedLead.proposals.map((p) => (
                    <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <span>
                        <strong>v{p.version}</strong> • {PROPOSAL_STATUS_LABELS[p.status]} •{" "}
                        {formatCurrencyBRL(p.amount)} ({formatDateBR(p.proposalDate)})
                      </span>
                      {p.pdfFileName && <span className="font-mono text-[11px]">{p.pdfFileName}</span>}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Etapa 13: Contratação */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-5 space-y-3">
              <h3 className="text-sm font-bold text-[var(--ink-primary)]">
                Etapa 13 • Contratação
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select
                  value={selectedLead.contract.status}
                  onChange={(e) => {
                    const st = e.target.value as ContractStatus;
                    updateJourneyById(
                      selectedLead.id,
                      (prev) => ({
                        ...prev,
                        currentStep: st === "contratado" ? 13 : prev.currentStep,
                        contract: {
                          ...prev.contract,
                          status: st,
                          signedAt: st === "contratado" ? new Date().toISOString() : prev.contract.signedAt,
                          updatedAt: new Date().toISOString(),
                        },
                      }),
                      `Atualizou status de contratação para ${CONTRACT_STATUS_LABELS[st]}`
                    );
                  }}
                  className="rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2 text-xs"
                >
                  {Object.entries(CONTRACT_STATUS_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={selectedLead.contract.notes}
                  onChange={(e) =>
                    updateJourneyById(selectedLead.id, (prev) => ({
                      ...prev,
                      contract: { ...prev.contract, notes: e.target.value },
                    }))
                  }
                  placeholder="Observações contratuais..."
                  className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
                />
              </div>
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
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--ink-primary)]">Gestão de Leads</h2>
          <p className="text-xs text-[var(--ink-secondary)]">
            Clique em um cliente para abrir a ficha completa, avaliar etapas 11 a 13 e publicar propostas.
          </p>
        </div>
      </div>

      {/* Filtros */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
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
          <option value="all">Todas as etapas (01-13)</option>
          {Array.from({ length: 13 }, (_, idx) => idx + 1).map((n) => (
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
            {filteredJourneys.map((j) => (
              <tr key={j.id} className="hover:bg-[var(--surface-canvas)]">
                <td className="px-4 py-3">
                  <p className="font-bold text-[var(--ink-primary)]">
                    {j.client.fullName || "Em preenchimento"}
                  </p>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    {j.client.whatsapp || j.client.email || "Sem contato"}
                  </p>
                </td>
                <td className="px-3 py-3">
                  {j.financial.modality ? FINANCIAL_MODALITY_LABELS[j.financial.modality] : "Não informado"}
                </td>
                <td className="px-3 py-3">{j.land.ownershipStatus || "Não informado"}</td>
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
                  {String(j.currentStep).padStart(2, "0")}/13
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
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
