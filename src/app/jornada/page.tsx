"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  CaretDown,
  CaretUp,
  Compass,
  X,
} from "@phosphor-icons/react";
import { BrandLogo } from "@/components/BrandLogo";
import { JourneyMap } from "@/components/JourneyMap";
import { Step01ClientData } from "@/components/journey/Step01ClientData";
import { Step02Financial } from "@/components/journey/Step02Financial";
import { Step03Land } from "@/components/journey/Step03Land";
import { Step04Projects } from "@/components/journey/Step04Projects";
import { Step05DownPayment } from "@/components/journey/Step05DownPayment";
import { Step06Schedule } from "@/components/journey/Step06Schedule";
import { Step07LandMedia } from "@/components/journey/Step07LandMedia";
import { Step08Appointment } from "@/components/journey/Step08Appointment";
import { Step09Review } from "@/components/journey/Step09Review";
import { Steps10To13Status } from "@/components/journey/Steps10To13Status";
import { usePlatform } from "@/context/PlatformContext";
import { journeyParams, track } from "@/lib/analytics";
import { computeJourneyProgress } from "@/lib/journeyEngine";
import { JOURNEY_STEPS_META } from "@/types/platform";

const TYPEFORM_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export default function JornadaPage() {
  const { hydrated, activeJourney, goToStep } = usePlatform();
  const prefersReduced = useReducedMotion();
  const [mapDrawerOpen, setMapDrawerOpen] = useState(false);

  const prevStepRef = useRef(activeJourney.currentStep);
  const [direction, setDirection] = useState<1 | -1>(1);

  // Início do funil: uma vez por visita, só para quem ainda não se identificou
  const startTracked = useRef(false);
  useEffect(() => {
    if (!hydrated || startTracked.current) return;
    startTracked.current = true;
    if (!activeJourney.client.fullName) track("jornada_iniciada", journeyParams(activeJourney));
  }, [hydrated, activeJourney]);

  useEffect(() => {
    if (activeJourney.currentStep !== prevStepRef.current) {
      setDirection(activeJourney.currentStep > prevStepRef.current ? 1 : -1);
      prevStepRef.current = activeJourney.currentStep;
      window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
    }
  }, [activeJourney.currentStep, prefersReduced]);

  const clampedStep = Math.min(12, activeJourney.currentStep);
  const progress = computeJourneyProgress(activeJourney);
  const hasChosenProposal = activeJourney.proposals.some((p) => p.selectedByClient);
  const barPercent = hasChosenProposal
    ? 100
    : Math.max(progress.percentComplete, Math.round((clampedStep / 12) * 100));
  const currentMeta =
    JOURNEY_STEPS_META.find((s) => s.number === clampedStep) ||
    JOURNEY_STEPS_META[0];

  const canGoPrev = clampedStep > 1;
  const nextStepNumber = clampedStep + 1;
  const nextStepState = progress.steps.find((s) => s.stepNumber === nextStepNumber);
  const canGoNext = clampedStep < 12 && Boolean(nextStepState?.canNavigate);

  // Gesto de arrastar para os lados (somente telas de toque / mobile)
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [swipeHint, setSwipeHint] = useState<string | null>(null);

  useEffect(() => {
    if (!swipeHint) return;
    const t = window.setTimeout(() => setSwipeHint(null), 2200);
    return () => window.clearTimeout(t);
  }, [swipeHint]);

  const isSwipeBlockedTarget = (target: EventTarget | null) => {
    let el = target instanceof Element ? target : null;
    while (el && el !== document.body) {
      if (
        el.matches(
          "input, textarea, select, [contenteditable='true'], [role='slider'], canvas, iframe, video, [data-no-swipe]"
        )
      ) {
        return true;
      }
      if (el instanceof HTMLElement && el.scrollWidth > el.clientWidth + 1) {
        const overflowX = window.getComputedStyle(el).overflowX;
        if (overflowX === "auto" || overflowX === "scroll") return true;
      }
      el = el.parentElement;
    }
    return false;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1 || window.innerWidth >= 640 || isSwipeBlockedTarget(e.target)) {
      touchStartRef.current = null;
      return;
    }
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || mapDrawerOpen) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.6) return;

    if (dx < 0) {
      if (canGoNext) {
        goToStep(nextStepNumber);
      } else if (clampedStep < 12) {
        setSwipeHint("Conclua esta etapa para avançar");
      }
    } else if (canGoPrev) {
      goToStep(clampedStep - 1);
    }
  };

  const renderActiveStep = () => {
    switch (clampedStep) {
      case 1:
        return <Step01ClientData />;
      case 2:
        return <Step02Financial />;
      case 3:
        return <Step03Land />;
      case 4:
        return <Step04Projects />;
      case 5:
        return <Step05DownPayment />;
      case 6:
        return <Step06Schedule />;
      case 7:
        return <Step07LandMedia />;
      case 8:
        return <Step08Appointment />;
      case 9:
        return <Step09Review />;
      case 10:
        return <Steps10To13Status stepNumber={10} />;
      case 11:
        return <Steps10To13Status stepNumber={11} />;
      case 12:
        return <Steps10To13Status stepNumber={12} />;
      default:
        return <Step01ClientData />;
    }
  };

  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-[#f7f9fa] text-[var(--ink-primary)]">
      {/* Barra superior minimalista estilo Typeform */}
      <header className="sticky top-0 z-40 bg-white/90 pt-[env(safe-area-inset-top)] backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label="Voltar ao início"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-white text-[var(--ink-secondary)] transition-colors hover:border-[#182932] hover:text-[#182932]"
            >
              <ArrowLeft size={16} weight="bold" aria-hidden="true" />
            </Link>
            <Link href="/" className="inline-flex items-center">
              <BrandLogo size={26} tone="dark" />
            </Link>
          </div>

          <div className="hidden items-center gap-2 text-xs text-[var(--ink-muted)] md:flex">
            <span className="font-mono font-semibold text-[#182932]">
              {String(clampedStep).padStart(2, "0")} / 12
            </span>
            <span>•</span>
            <span className="font-medium text-[var(--ink-secondary)]">
              {currentMeta.shortTitle}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setMapDrawerOpen(true)}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-full border border-[var(--border-strong)] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#182932] transition-colors hover:border-[#182932] hover:bg-[#182932] hover:text-white"
          >
            <Compass size={15} weight="duotone" aria-hidden="true" />
            <span>Mapa</span>
            <span className="rounded-full bg-[#e6f7f8] px-2 py-0.5 font-mono text-[10px] font-bold text-[#182932]">
              {barPercent}%
            </span>
          </button>
        </div>

        {/* Barra de progresso contínua no topo (assinatura Typeform) */}
        <div
          role="progressbar"
          aria-valuenow={barPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Progresso da jornada"
          className="h-1 w-full bg-[#e6eef1]"
        >
          <motion.div
            className="h-full bg-gradient-to-r from-[#182932] to-[#34b3b8]"
            initial={false}
            animate={{ width: `${Math.max(8, barPercent)}%` }}
            transition={{ duration: 0.45, ease: TYPEFORM_EASE }}
          />
        </div>
      </header>

      {/* Palco centralizado de foco total (uma estação por vez) */}
      <main
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 pt-8 pb-28 sm:px-6 sm:pt-12"
      >
        {!hydrated ? (
          <div className="space-y-4 py-12">
            <div className="h-6 w-32 animate-pulse rounded-md bg-[#e6eef1]" />
            <div className="h-12 w-3/4 animate-pulse rounded-lg bg-[#e6eef1]" />
            <div className="h-56 w-full animate-pulse rounded-2xl bg-white" />
          </div>
        ) : (
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={activeJourney.currentStep}
              custom={direction}
              initial={
                prefersReduced
                  ? { opacity: 1 }
                  : { opacity: 0, y: direction * 34 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, y: direction * -26 }
              }
              transition={{ duration: 0.36, ease: TYPEFORM_EASE }}
              className="w-full rounded-2xl border border-[#e3eaee] bg-white p-6 shadow-[0_12px_40px_-24px_rgba(24,41,50,0.18)] sm:p-10"
            >
              {renderActiveStep()}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      {/* Botão flutuante de voltar etapa (somente mobile) */}
      {hydrated && canGoPrev && (
        <button
          type="button"
          onClick={() => goToStep(clampedStep - 1)}
          aria-label="Voltar para a etapa anterior"
          className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-4 z-30 inline-flex h-11 items-center gap-1.5 rounded-full border border-[#182932]/15 bg-white/95 pr-4 pl-3 text-xs font-semibold text-[#182932] shadow-md backdrop-blur transition-colors active:bg-[#f1f5f7] sm:hidden"
        >
          <ArrowLeft size={16} weight="bold" aria-hidden="true" />
          <span>Voltar</span>
        </button>
      )}

      {/* Aviso curto quando o gesto de avançar é bloqueado */}
      <AnimatePresence>
        {swipeHint && (
          <motion.div
            role="status"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="fixed inset-x-0 bottom-20 z-30 mx-auto w-fit rounded-full bg-[#182932] px-4 py-2 text-xs font-medium text-white shadow-md sm:hidden"
          >
            {swipeHint}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dock flutuante inferior estilo Typeform (↑ / ↓) */}
      {hydrated && (
        <div className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-2 sm:right-6 sm:bottom-6">
          <div className="hidden items-center gap-2 rounded-xl border border-[#dce6ea] bg-white/95 px-3 py-2 text-[11px] text-[var(--ink-muted)] shadow-sm backdrop-blur sm:flex">
            <span className="font-mono font-semibold text-[#182932]">
              {String(clampedStep).padStart(2, "0")}/12
            </span>
            <span>{currentMeta.shortTitle}</span>
          </div>

          <div className="inline-flex overflow-hidden rounded-xl border border-[#182932]/20 bg-[#182932] text-white shadow-md">
            <button
              type="button"
              disabled={!canGoPrev}
              onClick={() => canGoPrev && goToStep(clampedStep - 1)}
              aria-label="Etapa anterior"
              title="Etapa anterior"
              className="flex h-10 w-10 items-center justify-center transition-colors hover:bg-white/10 disabled:opacity-35"
            >
              <CaretUp size={17} weight="bold" aria-hidden="true" />
            </button>
            <div className="my-2 w-px bg-white/15" aria-hidden="true" />
            <button
              type="button"
              disabled={!canGoNext}
              onClick={() => canGoNext && goToStep(nextStepNumber)}
              aria-label="Próxima etapa"
              title={
                canGoNext
                  ? "Próxima etapa"
                  : "Conclua esta etapa para avançar"
              }
              className="flex h-10 w-10 items-center justify-center transition-colors hover:bg-white/10 disabled:opacity-35"
            >
              <CaretDown size={17} weight="bold" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Drawer lateral do Mapa da Jornada (12 estações) */}
      <AnimatePresence>
        {mapDrawerOpen && (
          <>
            <motion.button
              type="button"
              aria-label="Fechar mapa da jornada"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMapDrawerOpen(false)}
              className="fixed inset-0 z-50 bg-[#182932]/45 backdrop-blur-[2px]"
            />
            <motion.aside
              aria-label="Mapa completo das 12 etapas"
              initial={prefersReduced ? { opacity: 0 } : { x: "100%" }}
              animate={{ x: 0, opacity: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { x: "100%" }}
              transition={{ duration: 0.3, ease: TYPEFORM_EASE }}
              className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-[#f7f9fa] shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] bg-white px-5 pb-4 pt-[calc(env(safe-area-inset-top)+1rem)]">
                <div>
                  <p className="text-sm font-bold text-[#182932]">
                    Mapa da Jornada
                  </p>
                  <p className="text-xs text-[var(--ink-muted)]">
                    Navegue entre as estações já liberadas
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setMapDrawerOpen(false)}
                  aria-label="Fechar mapa"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--ink-secondary)] hover:bg-[var(--surface-canvas)]"
                >
                  <X size={18} weight="bold" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
                <JourneyMap
                  journey={activeJourney}
                  onSelectStep={(step) => {
                    goToStep(step);
                    setMapDrawerOpen(false);
                  }}
                />
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
