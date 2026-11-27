"use client";

import React from "react";
import { usePlatform } from "@/context/PlatformContext";

export function AdminDashboardTab() {
  const { journeys, purchaseInterests } = usePlatform();

  const totalLeads = journeys.length;
  const startedJourneys = journeys.filter(
    (j) => j.client.fullName.trim().length > 0 || j.currentStep > 1
  ).length;
  const completedJourneys = journeys.filter((j) => Boolean(j.submittedAt)).length;
  const capitalProprio = journeys.filter(
    (j) => j.financial.modality === "CAPITAL_PROPRIO"
  ).length;
  const financiamentoCaixa = journeys.filter(
    (j) => j.financial.modality === "FINANCIAMENTO_CAIXA"
  ).length;
  const consorcio = journeys.filter(
    (j) => j.financial.modality === "CONSORCIO"
  ).length;
  const homeEquity = journeys.filter(
    (j) => j.financial.modality === "HOME_EQUITY"
  ).length;
  const emEstruturacao = journeys.filter(
    (j) => j.financial.status === "EM_ESTRUTURACAO"
  ).length;
  const possuiTerreno = journeys.filter(
    (j) => j.land.ownershipStatus === "JA_POSSUI"
  ).length;
  const procuraTerreno = journeys.filter(
    (j) =>
      j.land.ownershipStatus === "INTERESSE_CATALOGO" ||
      j.land.ownershipStatus === "EM_BUSCA_DE_TERRENO"
  ).length;
  const interessesTotal = purchaseInterests.length;
  const visitasImobiliarias =
    purchaseInterests.filter((i) => i.interestType === "agendar_visita").length +
    journeys.reduce(
      (acc, j) =>
        acc +
        j.appointments.filter((a) => a.appointmentType === "visita_empreendimento").length,
      0
    );
  const projetosCompletos = journeys.filter((j) => {
    const cats = new Set(j.projects.files.map((f) => f.category));
    return cats.has("arquitetonico") && cats.has("estrutural");
  }).length;
  const propostasEnviadas = journeys.filter((j) =>
    j.proposals.some((p) => ["disponivel", "enviada", "aguardando_retorno", "em_negociacao"].includes(p.status))
  ).length;
  const contratosRealizados = journeys.filter(
    (j) => j.contract.status === "contratado"
  ).length;

  const kpis = [
    { label: "Total de leads", value: totalLeads },
    { label: "Jornadas iniciadas", value: startedJourneys },
    { label: "Jornadas concluídas (enviadas)", value: completedJourneys },
    { label: "Capital próprio", value: capitalProprio },
    { label: "Financiamento Caixa", value: financiamentoCaixa },
    { label: "Consórcio", value: consorcio },
    { label: "Home Equity", value: homeEquity },
    { label: "Em estruturação financeira", value: emEstruturacao },
    { label: "Já possuem terreno", value: possuiTerreno },
    { label: "Procuram terreno", value: procuraTerreno },
    { label: "Interesses por empreendimento", value: interessesTotal },
    { label: "Visitas imobiliárias solicitadas", value: visitasImobiliarias },
    { label: "Leads com projetos completos", value: projetosCompletos },
    { label: "Propostas enviadas", value: propostasEnviadas },
    { label: "Contratos realizados", value: contratosRealizados },
  ];

  // Agrupamento de interesses por empreendimento
  const interestByDev = purchaseInterests.reduce<Record<string, number>>((acc, item) => {
    acc[item.developmentName] = (acc[item.developmentName] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-[var(--ink-primary)]">
          Dashboard Comercial
        </h2>
        <p className="text-xs text-[var(--ink-secondary)]">
          Indicadores consolidados em tempo real a partir das jornadas e solicitações registradas.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {kpis.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-[var(--border-subtle)] bg-white p-4"
          >
            <span className="block font-mono text-2xl font-bold text-[var(--ink-primary)]">
              {item.value}
            </span>
            <span className="mt-1 block text-xs text-[var(--ink-secondary)]">
              {item.label}
            </span>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-[var(--border-subtle)] bg-white p-5">
        <h3 className="text-sm font-bold text-[var(--ink-primary)]">
          Interesses por Empreendimento
        </h3>
        {Object.keys(interestByDev).length === 0 ? (
          <p className="mt-2 text-xs text-[var(--ink-muted)]">
            Nenhum interesse imobiliário registrado até o momento.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--border-subtle)] text-xs">
            {Object.entries(interestByDev).map(([devName, count]) => (
              <li key={devName} className="flex items-center justify-between py-2">
                <span className="font-medium text-[var(--ink-primary)]">{devName}</span>
                <span className="font-mono font-bold text-[var(--accent-primary)]">
                  {count} interesse(s)
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
