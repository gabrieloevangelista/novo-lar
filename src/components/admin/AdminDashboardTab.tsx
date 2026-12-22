"use client";

import { DevelopmentsMap } from "@/components/admin/DevelopmentsMap";
import React from "react";
import { AdminAccessCard } from "@/components/admin/AdminAccessCard";
import {
  Buildings,
  CheckCircle,
  CurrencyCircleDollar,
  FileText,
  Handshake,
  MapPin,
  Users,
} from "@phosphor-icons/react";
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
        j.appointments.filter(
          (a) => a.appointmentType === "visita_empreendimento" && a.status !== "cancelado"
        ).length,
      0
    );
  const projetosCompletos = journeys.filter((j) => {
    const cats = new Set(j.projects.files.map((f) => f.category));
    return cats.has("arquitetonico") && cats.has("estrutural");
  }).length;
  const propostasEnviadas = journeys.filter((j) =>
    j.proposals.some((p) =>
      ["disponivel", "enviada", "aguardando_retorno", "em_negociacao"].includes(p.status)
    )
  ).length;
  const contratosRealizados = journeys.filter(
    (j) => j.contract.status === "contratado"
  ).length;

  const completionRate =
    totalLeads > 0 ? Math.round((completedJourneys / totalLeads) * 100) : 0;

  const heroStats = [
    {
      label: "Total de Leads",
      value: totalLeads,
      sub: `${startedJourneys} jornada(s) iniciada(s)`,
      icon: Users,
      accent: "bg-[#182932] text-[#5cd5d9]",
    },
    {
      label: "Jornadas Enviadas",
      value: completedJourneys,
      sub: `${completionRate}% de conclusão`,
      icon: CheckCircle,
      accent: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Interesses Imobiliários",
      value: interessesTotal,
      sub: `${visitasImobiliarias} visita(s) solicitada(s)`,
      icon: Handshake,
      accent: "bg-sky-50 text-sky-700",
    },
    {
      label: "Contratos Realizados",
      value: contratosRealizados,
      sub: `${propostasEnviadas} proposta(s) enviada(s)`,
      icon: FileText,
      accent: "bg-amber-50 text-amber-700",
    },
  ];

  const financialBreakdown = [
    { label: "Capital próprio", value: capitalProprio },
    { label: "Financiamento Caixa", value: financiamentoCaixa },
    { label: "Consórcio", value: consorcio },
    { label: "Home Equity", value: homeEquity },
    { label: "Em estruturação financeira", value: emEstruturacao },
  ];

  const operationalFunnel = [
    { label: "Já possuem terreno", value: possuiTerreno },
    { label: "Procuram terreno", value: procuraTerreno },
    { label: "Visitas imobiliárias solicitadas", value: visitasImobiliarias },
    { label: "Leads com projetos completos", value: projetosCompletos },
    { label: "Propostas enviadas", value: propostasEnviadas },
  ];

  const maxFinancial = Math.max(1, ...financialBreakdown.map((f) => f.value));
  const maxFunnel = Math.max(1, ...operationalFunnel.map((f) => f.value));

  const interestByDev = Object.entries(
    purchaseInterests.reduce<Record<string, number>>((acc, item) => {
      acc[item.developmentName] = (acc[item.developmentName] || 0) + 1;
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1]);

  const maxInterest = Math.max(1, ...interestByDev.map(([, count]) => count));
  const recentJourneys = [...journeys]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {/* 4 KPIs principais */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {heroStats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 transition hover:border-[var(--border-strong)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[var(--ink-secondary)]">
                    {stat.label}
                  </p>
                  <p className="mt-2 font-mono text-3xl font-bold tracking-tight text-[var(--ink-primary)]">
                    {stat.value}
                  </p>
                </div>
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${stat.accent}`}
                >
                  <Icon size={20} weight="duotone" aria-hidden="true" />
                </div>
              </div>
              <p className="mt-3 border-t border-[var(--border-subtle)] pt-2.5 text-[11px] font-medium text-[var(--ink-muted)]">
                {stat.sub}
              </p>
            </div>
          );
        })}
      </div>

      {/* Breakdown Financeiro + Funil Terreno/Viabilidade */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CurrencyCircleDollar
                size={18}
                weight="duotone"
                className="text-[#182932]"
                aria-hidden="true"
              />
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                Perfil Financeiro dos Leads
              </h2>
            </div>
            <span className="font-mono text-[11px] text-[var(--ink-muted)]">
              Etapa 02
            </span>
          </div>

          <div className="space-y-3.5">
            {financialBreakdown.map((item) => {
              const pct = item.value > 0 ? Math.max(8, Math.round((item.value / maxFinancial) * 100)) : 0;
              return (
                <div key={item.label}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--ink-secondary)]">
                      {item.label}
                    </span>
                    <span className="font-mono font-bold text-[var(--ink-primary)]">
                      {item.value}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-canvas)]">
                    <div
                      className="h-full rounded-full bg-[#182932] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MapPin size={18} weight="duotone" className="text-[#182932]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                Terreno, Projetos e Viabilidade
              </h2>
            </div>
            <span className="font-mono text-[11px] text-[var(--ink-muted)]">
              Etapas 03 a 12
            </span>
          </div>

          <div className="space-y-3.5">
            {operationalFunnel.map((item) => {
              const pct = item.value > 0 ? Math.max(8, Math.round((item.value / maxFunnel) * 100)) : 0;
              return (
                <div key={item.label}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--ink-secondary)]">
                      {item.label}
                    </span>
                    <span className="font-mono font-bold text-[var(--ink-primary)]">
                      {item.value}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-canvas)]">
                    <div
                      className="h-full rounded-full bg-[#2a5466] transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <DevelopmentsMap />

      {/* Interesses por Empreendimento + Jornadas Recentes */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Buildings
                size={18}
                weight="duotone"
                className="text-[#182932]"
                aria-hidden="true"
              />
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                Interesses por Empreendimento
              </h2>
            </div>
            <span className="rounded-md bg-[var(--surface-canvas)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink-secondary)]">
              {interessesTotal} total
            </span>
          </div>

          {interestByDev.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--border-subtle)] px-4 py-6 text-center text-xs text-[var(--ink-muted)]">
              Nenhum interesse imobiliário registrado até o momento.
            </p>
          ) : (
            <ul className="space-y-3">
              {interestByDev.map(([devName, count]) => {
                const pct = Math.max(10, Math.round((count / maxInterest) * 100));
                return (
                  <li key={devName} className="space-y-1">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="truncate font-semibold text-[var(--ink-primary)]">
                        {devName}
                      </span>
                      <span className="shrink-0 font-mono font-bold text-[#182932]">
                        {count} {count === 1 ? "interesse" : "interesses"}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-canvas)]">
                      <div
                        className="h-full rounded-full bg-[#5cd5d9]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users size={18} weight="duotone" className="text-[#182932]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[var(--ink-primary)]">
                Jornadas Recentes
              </h2>
            </div>
            <span className="font-mono text-[11px] text-[var(--ink-muted)]">
              Últimas 5
            </span>
          </div>

          {recentJourneys.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--border-subtle)] px-4 py-6 text-center text-xs text-[var(--ink-muted)]">
              Nenhuma jornada iniciada ainda.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {recentJourneys.map((j) => (
                <li
                  key={j.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-[var(--ink-primary)]">
                      {j.client.fullName || "Visitante sem identificação"}
                    </p>
                    <p className="truncate font-mono text-[11px] text-[var(--ink-muted)]">
                      {j.protocol || "Em preenchimento"}
                      {j.land.city ? ` • ${j.land.city}` : ""}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-md bg-[var(--surface-canvas)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--ink-secondary)]">
                      Etapa {j.currentStep}/13
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        j.submittedAt
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {j.submittedAt ? "Enviada" : "Rascunho"}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <AdminAccessCard />
    </div>
  );
}
