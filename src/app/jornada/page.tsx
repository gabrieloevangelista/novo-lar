"use client";

import React from "react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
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

export default function JornadaPage() {
  const { hydrated, activeJourney, goToStep } = usePlatform();

  const renderActiveStep = () => {
    switch (activeJourney.currentStep) {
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
      case 13:
        return <Steps10To13Status stepNumber={13} />;
      default:
        return <Step01ClientData />;
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--surface-canvas)]">
      <AppHeader />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {!hydrated ? (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="h-[460px] animate-pulse rounded-2xl bg-[var(--surface-subtle)] lg:col-span-4" />
            <div className="h-[460px] animate-pulse rounded-2xl bg-[var(--surface-subtle)] lg:col-span-8" />
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            {/* Mapa visual sempre visível */}
            <div className="lg:sticky lg:top-24 lg:col-span-4">
              <JourneyMap journey={activeJourney} onSelectStep={goToStep} />
            </div>

            {/* Área da Estação Ativa */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-5 sm:p-8 lg:col-span-8">
              {renderActiveStep()}
            </div>
          </div>
        )}
      </main>
      <AppFooter />
    </div>
  );
}
