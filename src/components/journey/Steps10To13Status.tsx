"use client";

import React from "react";
import {
  CheckCircle,
  ClipboardText,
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

export function Steps10To13Status({ stepNumber }: { stepNumber: 10 | 11 | 12 | 13 }) {
  const { activeJourney, goToStep } = usePlatform();

  if (stepNumber === 10) {
    return (
      <section aria-labelledby="step-10-heading" className="space-y-6">
        <div className="rounded-2xl border border-[#b7dec9] bg-[var(--accent-soft)] p-6">
          <div className="flex items-start gap-3.5">
            <CheckCircle size={32} weight="fill" className="shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
            <div>
              <span className="font-mono text-xs font-semibold uppercase text-[var(--accent-primary)]">
                Etapa 10 de 13 • Envio Concluído
              </span>
              <h1
                id="step-10-heading"
                className="mt-1 text-2xl font-bold tracking-tight text-[var(--ink-primary)]"
              >
                Suas informações foram recebidas!
              </h1>
              <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
                Agora temos as informações iniciais para viabilizar sua construção, concluir a
                avaliação técnica e conectar seu projeto aos construtores ideais.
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
                Avaliação Técnica pela equipe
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
            Etapa 11 de 13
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

  if (stepNumber === 12) {
    return (
      <section aria-labelledby="step-12-heading" className="space-y-6">
        <div className="border-b border-[var(--border-subtle)] pb-5">
          <span className="font-mono text-xs font-semibold uppercase text-[var(--accent-primary)]">
            Etapa 12 de 13
          </span>
          <h1
            id="step-12-heading"
            className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--ink-primary)]"
          >
            Proposta Comercial
          </h1>
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">
            Acompanhe o histórico de versões e visualize sua proposta comercial em PDF assim que
            disponibilizada pela equipe.
          </p>
        </div>

        {activeJourney.proposals.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-canvas)] p-6 text-sm text-[var(--ink-secondary)]">
            Sua proposta comercial ainda está em elaboração pela equipe técnica e comercial.
          </div>
        ) : (
          <div className="space-y-3">
            {activeJourney.proposals.map((prop) => (
              <div
                key={prop.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-white p-5"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[var(--accent-primary)]">
                      Versão v{prop.version}
                    </span>
                    <span className="rounded-md bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-primary)]">
                      {PROPOSAL_STATUS_LABELS[prop.status]}
                    </span>
                  </div>
                  <p className="text-lg font-bold text-[var(--ink-primary)]">
                    {formatCurrencyBRL(prop.amount)}
                  </p>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    Data: {formatDateBR(prop.proposalDate)} • Responsável: {prop.responsible}
                  </p>
                  {prop.notes && (
                    <p className="text-xs text-[var(--ink-secondary)]">{prop.notes}</p>
                  )}
                </div>

                {prop.pdfDataUrl && (
                  <a
                    href={prop.pdfDataUrl}
                    download={prop.pdfFileName || `proposta-v${prop.version}.pdf`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--ink-primary)] px-4 py-2 text-xs font-bold text-white"
                  >
                    <FilePdf size={18} weight="bold" aria-hidden="true" />
                    Visualizar PDF
                  </a>
                )}
              </div>
            ))}
          </div>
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
