"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle, PencilSimple } from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import {
  DOWN_PAYMENT_LABELS,
  FINANCIAL_MODALITY_LABELS,
  FINANCIAL_STATUS_LABELS,
} from "@/lib/seedData";
import { formatCurrencyBRL, formatDateBR } from "@/lib/integrations";

export function Step09Review() {
  const {
    activeJourney,
    purchaseInterests,
    updateActiveJourney,
    submitActiveJourney,
    goToStep,
  } = usePlatform();
  const [error, setError] = useState<string | null>(null);

  const myInterests = purchaseInterests.filter(
    (item) => item.journeyId === activeJourney.id
  );

  const handleConfirm = () => {
    if (!activeJourney.client.lgpdAccepted) {
      setError("Você precisa aceitar a Política de Privacidade e o tratamento de dados (LGPD) para enviar.");
      return;
    }
    setError(null);
    submitActiveJourney();
  };

  const SummaryBlock = ({
    title,
    step,
    children,
  }: {
    title: string;
    step: number;
    children: React.ReactNode;
  }) => (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-4">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
        <h2 className="text-sm font-bold text-[var(--ink-primary)]">{title}</h2>
        <button
          type="button"
          onClick={() => goToStep(step)}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
        >
          <PencilSimple size={14} aria-hidden="true" />
          Editar
        </button>
      </div>
      <div className="mt-3 space-y-1 text-xs text-[var(--ink-secondary)]">{children}</div>
    </div>
  );

  return (
    <section aria-labelledby="step-09-heading" className="space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <span className="text-xs font-medium text-[var(--ink-muted)]">
          Etapa 09 de 12
        </span>
        <h1
          id="step-09-heading"
          className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl"
        >
          Revisão das Informações
        </h1>
        <p className="mt-2 max-w-[64ch] text-sm text-[var(--ink-secondary)]">
          Confira todos os dados antes do envio oficial. Você pode editar qualquer etapa agora.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SummaryBlock title="01. Dados Pessoais" step={1}>
          <p><strong>Nome:</strong> {activeJourney.client.fullName || "Não informado"}</p>
          <p><strong>CPF / CNPJ:</strong> {activeJourney.client.document || "Não informado"}</p>
          <p><strong>E-mail:</strong> {activeJourney.client.email || "Não informado"}</p>
          <p><strong>WhatsApp:</strong> {activeJourney.client.whatsapp || "Não informado"}</p>
          <p>
            <strong>Objetivo:</strong>{" "}
            {activeJourney.client.constructionPurpose === "morar"
              ? "Construir para morar"
              : activeJourney.client.constructionPurpose === "investir"
                ? "Construir para investir"
                : "Não informado"}
          </p>
        </SummaryBlock>

        <SummaryBlock title="02. Estrutura Financeira" step={2}>
          <p>
            <strong>Modalidade:</strong>{" "}
            {activeJourney.financial.modality
              ? FINANCIAL_MODALITY_LABELS[activeJourney.financial.modality]
              : "Não definida"}
          </p>
          <p>
            <strong>Situação financeira:</strong>{" "}
            {FINANCIAL_STATUS_LABELS[activeJourney.financial.status]}
          </p>
          {activeJourney.financial.approximateAmount && (
            <p>
              <strong>Valor aproximado:</strong>{" "}
              {formatCurrencyBRL(activeJourney.financial.approximateAmount)}
            </p>
          )}
        </SummaryBlock>

        <SummaryBlock title="03. Situação do Terreno" step={3}>
          <p>
            <strong>Status:</strong>{" "}
            {activeJourney.land.ownershipStatus === "JA_POSSUI"
              ? "Já possui terreno"
              : activeJourney.land.ownershipStatus === "INTERESSE_CATALOGO"
                ? "Interesse registrado no catálogo (não adquirido)"
                : "Em busca de terreno"}
          </p>
          {activeJourney.land.ownershipStatus === "JA_POSSUI" ? (
            <>
              <p>
                <strong>Endereço:</strong> {activeJourney.land.street},{" "}
                {activeJourney.land.noNumber ? "S/N" : activeJourney.land.streetNumber},{" "}
                {activeJourney.land.city}/{activeJourney.land.state}
              </p>
              {activeJourney.land.condominiumName && (
                <p>
                  <strong>Condomínio/Loteamento:</strong> {activeJourney.land.condominiumName} (Q{" "}
                  {activeJourney.land.block || "-"} / L {activeJourney.land.lotNumber || "-"})
                </p>
              )}
              {activeJourney.land.landStandard && (
                <p>
                  <strong>Padrão do loteamento:</strong> {activeJourney.land.landStandard.replace("_", " ")}
                </p>
              )}
              {activeJourney.land.totalAreaM2 && (
                <p><strong>Área total:</strong> {activeJourney.land.totalAreaM2} m²</p>
              )}
            </>
          ) : (
            <>
              {myInterests.length > 0 && (
                <p>
                  <strong>Empreendimentos de interesse:</strong>{" "}
                  {myInterests.map((i) => i.developmentName).join(", ")}
                </p>
              )}
              {activeJourney.land.preferredRegion && (
                <p><strong>Região preferida:</strong> {activeJourney.land.preferredRegion}</p>
              )}
            </>
          )}
        </SummaryBlock>

        <SummaryBlock title="04. Projetos da Construção" step={4}>
          <p>
            <strong>Possui projeto:</strong>{" "}
            {activeJourney.projects.hasProject ? "Sim" : "Não (pendente)"}
          </p>
          <p>
            <strong>Arquivos enviados:</strong> {activeJourney.projects.files.length} arquivo(s)
          </p>
        </SummaryBlock>

        <SummaryBlock title="05 e 06. Entrada e Previsão de Início" step={5}>
          <p>
            <strong>Pagamento inicial:</strong>{" "}
            {activeJourney.downPayment.method
              ? DOWN_PAYMENT_LABELS[activeJourney.downPayment.method]
              : "Não definido"}
          </p>
          {activeJourney.downPayment.percentage ? (
            <p>
              <strong>Percentual de entrada:</strong>{" "}
              {activeJourney.downPayment.percentage}%
              {activeJourney.downPayment.approximateAmount
                ? ` (${formatCurrencyBRL(activeJourney.downPayment.approximateAmount)})`
                : ""}
            </p>
          ) : (
            activeJourney.downPayment.approximateAmount && (
              <p>
                <strong>Entrada aproximada:</strong>{" "}
                {formatCurrencyBRL(activeJourney.downPayment.approximateAmount)}
              </p>
            )
          )}
          <p>
            <strong>Previsão de início:</strong>{" "}
            {formatDateBR(activeJourney.schedulePlan.desiredStartDate)}
            {activeJourney.schedulePlan.isEstimated ? " (Estimada)" : ""}
          </p>
          {activeJourney.schedulePlan.constructionDuration && (
            <p>
              <strong>Prazo desejado de construção:</strong>{" "}
              {activeJourney.schedulePlan.constructionDuration.replace("_", " ").replace(/^(\d+)/, "Até $1")}
            </p>
          )}
        </SummaryBlock>

        <SummaryBlock title="07 e 08. Fotos e Agendamentos" step={7}>
          <p><strong>Fotos e vídeos:</strong> {activeJourney.landMedia.length} arquivo(s)</p>
          <p>
            <strong>Agendamentos:</strong> {activeJourney.appointments.filter((a) => a.status !== "cancelado").length} solicitação(ões)
          </p>
        </SummaryBlock>
      </div>

      {/* Aceite obrigatório LGPD */}
      <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface-canvas)] p-4">
        <label className="flex items-start gap-3 text-xs leading-relaxed text-[var(--ink-primary)]">
          <input
            type="checkbox"
            checked={activeJourney.client.lgpdAccepted}
            onChange={(e) => {
              setError(null);
              const accepted = e.target.checked;
              updateActiveJourney((prev) => ({
                ...prev,
                client: {
                  ...prev.client,
                  lgpdAccepted: accepted,
                  lgpdAcceptedAt: accepted ? new Date().toISOString() : null,
                },
              }));
            }}
            className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[var(--accent-primary)]"
          />
          <span>
            Li e concordo com a{" "}
            <Link href="/privacidade" target="_blank" className="font-bold text-[var(--accent-primary)] underline">
              Política de Privacidade e Tratamento de Dados (LGPD)
            </Link>
            , autorizando o uso das minhas informações para análise técnica, comercial e
            direcionamento a parceiros imobiliários ou técnicos quando solicitado.
          </span>
        </label>
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[var(--border-subtle)] pt-5 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={() => goToStep(8)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-white px-5 py-2.5 text-sm font-semibold"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Voltar
        </button>

        <button
          type="button"
          onClick={handleConfirm}
          className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-7 py-3 text-sm font-bold tracking-wide uppercase text-white hover:bg-[var(--accent-hover)]"
        >
          <CheckCircle size={18} weight="bold" aria-hidden="true" />
          CONFIRMAR E ENVIAR
        </button>
      </div>
    </section>
  );
}
