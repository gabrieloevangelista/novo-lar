"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import {
  Check,
  Clock,
  CaretDown,
  CaretUp,
  LockSimple,
  MapPin,
  MagnifyingGlass,
  WarningCircle,
  GitBranch,
  ArrowRight,
} from "@phosphor-icons/react";
import type { ClientJourneyRecord, StepStatus } from "@/types/platform";
import {
  computeJourneyProgress,
  type ComputedStepState,
} from "@/lib/journeyEngine";
import { FINANCIAL_MODALITY_LABELS } from "@/lib/seedData";
import { DestinationHouseIllustration } from "@/components/DestinationHouseIllustration";

interface JourneyMapProps {
  journey: ClientJourneyRecord;
  onSelectStep: (stepNumber: number) => void;
  adminOverrideNavigation?: boolean;
}

function StationIcon({ status }: { status: StepStatus }) {
  switch (status) {
    case "concluida":
      return <Check size={13} weight="bold" aria-hidden="true" />;
    case "atual":
      return <MapPin size={13} weight="fill" aria-hidden="true" />;
    case "proxima":
      return <ArrowRight size={13} weight="bold" aria-hidden="true" />;
    case "em_analise":
      return <MagnifyingGlass size={13} weight="bold" aria-hidden="true" />;
    case "aguardando_cliente":
      return <Clock size={13} weight="bold" aria-hidden="true" />;
    case "bloqueada":
    default:
      return <LockSimple size={13} weight="bold" aria-hidden="true" />;
  }
}

export function JourneyMap({
  journey,
  onSelectStep,
  adminOverrideNavigation = false,
}: JourneyMapProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);
  const progress = computeJourneyProgress(journey);
  const isContracted = journey.contract.status === "contratado";

  const handleStationClick = (step: ComputedStepState) => {
    if (!adminOverrideNavigation && !step.canNavigate) {
      setLockedNotice(
        `Etapa ${String(step.stepNumber).padStart(2, "0")} bloqueada: ${step.lockReason || "complete as etapas anteriores."}`
      );
      return;
    }
    setLockedNotice(null);
    onSelectStep(step.stepNumber);
    setMobileExpanded(false);
  };

  const renderBranchIndicator = (stepNumber: number) => {
    if (stepNumber === 2) {
      const mod = journey.financial.modality;
      return (
        <div className="ml-11 mt-1 mb-2 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-1.5 text-xs">
          <div className="flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
            <GitBranch size={13} aria-hidden="true" />
            <span>
              {mod
                ? `${FINANCIAL_MODALITY_LABELS[mod]}${
                    journey.financial.status === "EM_ESTRUTURACAO"
                      ? " (Em estruturação)"
                      : ""
                  }`
                : "Rota financeira condicional"}
            </span>
          </div>
        </div>
      );
    }

    if (stepNumber === 3) {
      const own = journey.land.ownershipStatus;
      return (
        <div className="ml-11 mt-1 mb-2 grid grid-cols-2 gap-1.5 text-[11px]">
          <div
            className={`rounded-md border px-2 py-1.5 ${
              own === "JA_POSSUI"
                ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                : "border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--ink-muted)]"
            }`}
          >
            <span className="block font-semibold">Já tenho terreno</span>
            <span className="block text-[10px]">Localização e lote</span>
          </div>
          <div
            className={`rounded-md border px-2 py-1.5 ${
              own === "INTERESSE_CATALOGO" || own === "EM_BUSCA_DE_TERRENO"
                ? "border-amber-600 bg-amber-50 text-amber-900"
                : "border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--ink-muted)]"
            }`}
          >
            <span className="block font-semibold">Preciso comprar</span>
            <span className="block text-[10px]">Catálogo e contato</span>
          </div>
        </div>
      );
    }

    if (stepNumber === 4) {
      const hasProj = journey.projects.hasProject;
      return (
        <div className="ml-11 mt-1 mb-2 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3 py-1.5 text-xs text-[var(--ink-muted)]">
          {hasProj === true
            ? `${journey.projects.files.length} arquivo(s) de projeto enviado(s)`
            : hasProj === false
              ? "Projetos pendentes (vitrine de parceiros)"
              : "Upload de projetos ou indicação técnica"}
        </div>
      );
    }

    return null;
  };

  return (
    <aside
      aria-label="Mapa Visual da Jornada"
      className="rounded-xl border border-[var(--border-subtle)] bg-white"
    >
      {/* Cabeçalho de Progresso */}
      <div className="border-b border-[var(--border-subtle)] p-4 sm:p-5">
        <div className="flex items-baseline justify-between gap-3">
          <div>
            <h2 className="text-base font-bold tracking-tight text-[var(--ink-primary)]">
              Mapa da Jornada
            </h2>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              Etapa {String(progress.currentStep).padStart(2, "0")} de {progress.totalSteps}
            </p>
          </div>

          <div className="text-right">
            <span className="font-mono text-xl font-bold text-[var(--accent-primary)]">
              {progress.percentComplete}%
            </span>
            <span className="block text-[11px] text-[var(--ink-muted)]">concluído</span>
          </div>
        </div>

        <div
          className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]"
          role="progressbar"
          aria-valuenow={progress.percentComplete}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresso real da jornada"
        >
          <motion.div
            className="h-full rounded-full bg-[var(--accent-primary)]"
            initial={false}
            animate={{ width: `${progress.percentComplete}%` }}
            transition={{ type: "spring", stiffness: 120, damping: 22 }}
          />
        </div>

        <div className="mt-3 space-y-1 text-xs">
          <div className="flex items-center justify-between gap-2 text-[var(--ink-secondary)]">
            <span>Próxima atividade</span>
            <span className="truncate font-semibold text-[var(--ink-primary)]">
              {progress.nextActivity}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2 text-[var(--ink-secondary)]">
            <span>Etapas pendentes</span>
            <span className="font-mono font-semibold text-[var(--ink-primary)]">
              {progress.pendingSteps.length} de 13
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileExpanded((v) => !v)}
          className="mt-3 flex min-h-[44px] w-full items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] lg:hidden"
        >
          <span>{mobileExpanded ? "Ocultar mapa completo" : "Ver mapa completo das 13 etapas"}</span>
          {mobileExpanded ? (
            <CaretUp size={16} aria-hidden="true" />
          ) : (
            <CaretDown size={16} aria-hidden="true" />
          )}
        </button>
      </div>

      {lockedNotice && (
        <div
          role="alert"
          className="mx-4 mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
        >
          <WarningCircle size={16} weight="fill" className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{lockedNotice}</span>
        </div>
      )}

      {/* Trilha Visual de Estações */}
      <div className={`${mobileExpanded ? "block" : "hidden"} p-4 sm:p-5 lg:block`}>
        <ol className="relative space-y-0.5">
          {progress.steps.map((step, index) => {
            const isCurrent = step.status === "atual";
            const isDone = step.isReallyCompleted;
            const isLast = index === progress.steps.length - 1;

            return (
              <li key={step.stepNumber} className="relative">
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-8 left-[21px] bottom-[-10px] w-[2px] ${
                      isDone ? "bg-[var(--accent-primary)]" : "bg-[var(--border-subtle)]"
                    }`}
                  />
                )}

                <button
                  type="button"
                  onClick={() => handleStationClick(step)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`relative flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left transition-colors ${
                    isCurrent
                      ? "bg-[var(--accent-soft)]"
                      : step.canNavigate || adminOverrideNavigation
                        ? "hover:bg-[var(--surface-canvas)]"
                        : "opacity-70 hover:bg-[var(--surface-canvas)]"
                  }`}
                >
                  <span
                    className={`relative z-10 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                      step.status === "concluida"
                        ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                        : step.status === "atual"
                          ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-white ring-4 ring-[var(--accent-primary)]/20"
                          : step.status === "aguardando_cliente"
                            ? "border-amber-600 bg-amber-50 text-amber-800"
                            : step.status === "em_analise"
                              ? "border-sky-600 bg-sky-50 text-sky-800"
                              : step.status === "proxima"
                                ? "border-[var(--ink-primary)] bg-white text-[var(--ink-primary)]"
                                : "border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--ink-muted)]"
                    }`}
                  >
                    <StationIcon status={step.status} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-xs font-bold text-[var(--ink-primary)]">
                        <span className="mr-1.5 font-mono text-[11px] font-medium text-[var(--ink-muted)]">
                          {String(step.stepNumber).padStart(2, "0")}
                        </span>
                        {step.shortTitle}
                      </span>

                      {isCurrent && (
                        <span className="rounded bg-[var(--ink-primary)] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          VOCÊ ESTÁ AQUI
                        </span>
                      )}
                      {step.status === "aguardando_cliente" && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900">
                          Aguardando cliente
                        </span>
                      )}
                      {step.status === "em_analise" && (
                        <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-semibold text-sky-900">
                          Em análise
                        </span>
                      )}
                    </div>

                    <p className="mt-0.5 line-clamp-2 text-[11px] text-[var(--ink-muted)]">
                      {step.statusSummary}
                    </p>
                  </div>
                </button>

                {renderBranchIndicator(step.stepNumber)}
              </li>
            );
          })}
        </ol>

        <div className="mt-4">
          <DestinationHouseIllustration contracted={isContracted} compact />
        </div>
      </div>
    </aside>
  );
}
