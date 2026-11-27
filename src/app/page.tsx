"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Compass,
  LockSimple,
  MagnifyingGlass,
  MapPin,
  MapTrifold,
} from "@phosphor-icons/react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { DestinationHouseIllustration } from "@/components/DestinationHouseIllustration";
import { usePlatform } from "@/context/PlatformContext";
import { computeJourneyProgress } from "@/lib/journeyEngine";

export default function HomePage() {
  const router = useRouter();
  const { activeJourney, regions, developments, resumeJourneyByProtocol } = usePlatform();

  const [barTab, setBarTab] = useState<"loteamentos" | "protocolo">("loteamentos");
  const [selectedCity, setSelectedCity] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [protocolQuery, setProtocolQuery] = useState("");
  const [protocolError, setProtocolError] = useState<string | null>(null);

  const progress = computeJourneyProgress(activeJourney);
  const previewSteps = progress.steps.slice(0, 6);

  const availableCities = useMemo(() => {
    const set = new Set(developments.filter((d) => d.isActive).map((d) => d.city));
    return Array.from(set).sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [developments]);

  const handleSearchBarSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (barTab === "protocolo") {
      if (!protocolQuery.trim()) {
        setProtocolError("Informe seu protocolo ou e-mail cadastrado.");
        return;
      }
      const found = resumeJourneyByProtocol(protocolQuery);
      if (!found) {
        setProtocolError("Nenhuma jornada localizada com esse protocolo ou e-mail.");
        return;
      }
      setProtocolError(null);
      router.push("/jornada");
      return;
    }

    const params = new URLSearchParams();
    if (selectedCategory !== "all") params.set("regiao", selectedCategory);
    const qs = params.toString();
    router.push(qs ? `/terrenos?${qs}` : "/terrenos");
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--surface-canvas)]">
      <AppHeader />

      <main className="flex-1">
        {/* Faixa superior estilo Revo com barra flutuante de busca */}
        <section className="rounded-b-[24px] bg-[var(--surface-strong)] px-4 pt-4 pb-10 text-white sm:px-6 lg:px-8">
          <div className="mx-auto max-w-[1100px]">
            {/* Abas da barra flutuante */}
            <div role="tablist" aria-label="Acesso rápido" className="flex flex-wrap gap-1">
              <button
                type="button"
                role="tab"
                aria-selected={barTab === "loteamentos"}
                onClick={() => {
                  setBarTab("loteamentos");
                  setProtocolError(null);
                }}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-t-[10px] px-4 py-2 text-xs font-medium transition-colors duration-200 ${
                  barTab === "loteamentos"
                    ? "bg-[var(--surface-strong-hover)] text-[var(--accent-cyan)]"
                    : "text-white/75 hover:text-white"
                }`}
              >
                <MapTrifold size={15} aria-hidden="true" />
                <span>Explorar Loteamentos</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={barTab === "protocolo"}
                onClick={() => setBarTab("protocolo")}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-t-[10px] px-4 py-2 text-xs font-medium transition-colors duration-200 ${
                  barTab === "protocolo"
                    ? "bg-[var(--surface-strong-hover)] text-[var(--accent-cyan)]"
                    : "text-white/75 hover:text-white"
                }`}
              >
                <Compass size={15} aria-hidden="true" />
                <span>Retomar por Protocolo</span>
              </button>
            </div>

            {/* Barra horizontal limpa */}
            <form
              onSubmit={handleSearchBarSubmit}
              className="rounded-b-[12px] rounded-tr-[12px] bg-[var(--surface-strong-hover)] p-2.5 shadow-[var(--shadow-elevated)]"
            >
              {barTab === "loteamentos" ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <div className="rounded-[8px] bg-white px-3.5 py-2 sm:col-span-5">
                    <label
                      htmlFor="home-category"
                      className="block text-[11px] font-medium text-[var(--ink-muted)]"
                    >
                      Região ou Categoria
                    </label>
                    <select
                      id="home-category"
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="mt-0.5 w-full bg-transparent text-sm font-medium text-[var(--ink-primary)] focus:outline-none"
                    >
                      <option value="all">Todas as regiões</option>
                      <option value="momentum">Momentum (10 empreendimentos)</option>
                      {regions
                        .filter((r) => r.active)
                        .map((reg) => (
                          <option key={reg.id} value={reg.slug}>
                            {reg.name}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="rounded-[8px] bg-white px-3.5 py-2 sm:col-span-5">
                    <label
                      htmlFor="home-city"
                      className="block text-[11px] font-medium text-[var(--ink-muted)]"
                    >
                      Cidade de referência
                    </label>
                    <select
                      id="home-city"
                      value={selectedCity}
                      onChange={(e) => setSelectedCity(e.target.value)}
                      className="mt-0.5 w-full bg-transparent text-sm font-medium text-[var(--ink-primary)] focus:outline-none"
                    >
                      <option value="all">Interior de São Paulo</option>
                      {availableCities.map((city) => (
                        <option key={city} value={city}>
                          {city}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="flex min-h-[52px] items-center justify-center gap-2 rounded-[8px] bg-[#788890] px-5 text-sm font-medium text-white transition-colors duration-200 hover:bg-[var(--accent-cyan)] hover:text-[var(--surface-strong)] sm:col-span-2"
                  >
                    <MagnifyingGlass size={16} aria-hidden="true" />
                    <span>Buscar</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                  <div className="rounded-[8px] bg-white px-3.5 py-2 sm:col-span-9">
                    <label
                      htmlFor="protocol-lookup"
                      className="block text-[11px] font-medium text-[var(--ink-muted)]"
                    >
                      Protocolo ou e-mail cadastrado
                    </label>
                    <input
                      id="protocol-lookup"
                      type="text"
                      value={protocolQuery}
                      onChange={(e) => setProtocolQuery(e.target.value)}
                      placeholder="Ex: LAR-20261126-ABCD ou seu@email.com.br"
                      className="mt-0.5 w-full bg-transparent text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="flex min-h-[52px] items-center justify-center rounded-[8px] bg-[var(--accent-cyan)] px-5 text-sm font-semibold text-[var(--surface-strong)] transition-opacity duration-200 hover:opacity-90 sm:col-span-3"
                  >
                    Retomar jornada
                  </button>
                </div>
              )}

              {protocolError && (
                <p role="alert" className="mt-2 px-1 text-xs font-medium text-amber-300">
                  {protocolError}
                </p>
              )}
            </form>
          </div>
        </section>

        {/* Hero amplo, leve e minimalista com foto realista de capa */}
        <section className="bg-white">
          <div className="mx-auto max-w-[1440px] px-4 pt-12 pb-14 sm:px-6 lg:px-8 lg:pt-16 lg:pb-20">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <h1 className="text-4xl font-normal tracking-tight text-[var(--ink-primary)] sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
                  A Jornada para o seu novo lar no campo.
                </h1>

                <p className="mt-5 max-w-[54ch] text-base leading-relaxed text-[var(--ink-muted)] sm:text-lg">
                  Nosso foco é conduzir todas as etapas de viabilização da sua obra: da captação do
                  recurso e definição do terreno no interior de São Paulo até os projetos e a
                  conexão com os construtores.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link
                    href="/jornada"
                    className="inline-flex min-h-[46px] items-center justify-center rounded-[8px] border border-[var(--surface-strong)] bg-[var(--surface-strong)] px-6 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-[var(--surface-strong-hover)]"
                  >
                    {progress.completedCount > 0
                      ? `Continuar na etapa ${String(progress.currentStep).padStart(2, "0")}`
                      : "Iniciar minha jornada"}
                  </Link>

                  <Link
                    href="/terrenos"
                    className="inline-flex min-h-[46px] items-center justify-center rounded-[8px] border border-[var(--surface-strong)] bg-white px-6 py-2.5 text-sm font-medium text-[var(--surface-strong)] transition-colors duration-200 hover:bg-[var(--surface-subtle)]"
                  >
                    Ver loteamentos
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="overflow-hidden rounded-[18px] border border-[var(--border-subtle)] bg-[var(--surface-subtle)]">
                  <img
                    src="/images/hero-casa-campo.jpg"
                    alt="Residência contemporânea de alto padrão no interior de São Paulo"
                    width={1600}
                    height={900}
                    fetchPriority="high"
                    className="aspect-[16/10] w-full object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Trilha atual + 3 pilares + foto editorial médio padrão */}
            <div className="mt-16 grid grid-cols-1 items-start gap-10 border-t border-[var(--border-subtle)] pt-14 lg:grid-cols-12">
              <div className="space-y-8 lg:col-span-7">
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                  <div>
                    <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                      01. Captação do recurso
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                      Capital próprio, Caixa, consórcio, Home Equity ou consultoria parceira.
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                      02. Definição do terreno
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                      Seleção do seu residencial ou vitrine de loteamentos no interior paulista.
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[var(--ink-secondary)]">
                      03. Conexão com construtores
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                      Projetos, avaliação técnica, proposta comercial em PDF e contratação.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 items-center gap-6 overflow-hidden rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-canvas)] sm:grid-cols-12">
                  <div className="sm:col-span-6">
                    <img
                      src="/images/casa-medio-padrao.jpg"
                      alt="Casa contemporânea de médio padrão em loteamento residencial"
                      width={1200}
                      height={750}
                      className="h-full min-h-[210px] w-full object-cover"
                    />
                  </div>
                  <div className="p-5 sm:col-span-6">
                    <h2 className="text-lg font-medium text-[var(--ink-primary)]">
                      Por que a Novo Lar nasceu?
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                      Entenda o problema real de quem tenta tirar uma obra do papel sem uma ordem
                      entre recurso, terreno e construtor.
                    </p>
                    <Link
                      href="/sobre"
                      className="mt-4 inline-flex text-sm font-semibold text-[var(--ink-secondary)] hover:underline"
                    >
                      Conhecer nossa história
                    </Link>
                  </div>
                </div>
              </div>

              {/* Prévia viva da trilha real */}
              <div className="lg:col-span-5">
                <div className="rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-6">
                  <div className="flex items-baseline justify-between border-b border-[var(--border-subtle)] pb-4">
                    <h2 className="text-base font-medium text-[var(--ink-primary)]">
                      Sua trilha atual
                    </h2>
                    <span className="font-mono text-xs font-semibold text-[var(--ink-secondary)]">
                      {progress.percentComplete}% concluído
                    </span>
                  </div>

                  <ol className="mt-3 divide-y divide-[var(--border-subtle)]">
                    {previewSteps.map((step) => {
                      const isCurrent = step.status === "atual";
                      const isDone = step.isReallyCompleted;
                      return (
                        <li
                          key={step.stepNumber}
                          className="flex items-center justify-between gap-3 py-3 text-sm"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${
                                isDone
                                  ? "bg-[var(--surface-strong)] text-[var(--accent-cyan)]"
                                  : isCurrent
                                    ? "bg-[var(--surface-strong)] text-white"
                                    : "bg-white text-[var(--ink-muted)] border border-[var(--border-subtle)]"
                              }`}
                            >
                              {isDone ? (
                                <Check size={13} weight="bold" aria-hidden="true" />
                              ) : isCurrent ? (
                                <MapPin size={13} weight="fill" aria-hidden="true" />
                              ) : (
                                <LockSimple size={12} aria-hidden="true" />
                              )}
                            </span>
                            <span
                              className={`truncate ${
                                isCurrent
                                  ? "font-semibold text-[var(--ink-primary)]"
                                  : "text-[var(--ink-muted)]"
                              }`}
                            >
                              {String(step.stepNumber).padStart(2, "0")}. {step.shortTitle}
                            </span>
                          </div>
                          {isCurrent && (
                            <span className="shrink-0 rounded-[5px] bg-[var(--surface-strong)] px-2 py-0.5 text-[10px] font-medium text-white">
                              Você está aqui
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ol>

                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-4 text-xs text-[var(--ink-muted)]">
                    <span>13 estações até a contratação</span>
                    <Link
                      href="/jornada"
                      className="font-semibold text-[var(--ink-secondary)] hover:underline"
                    >
                      Abrir mapa completo
                    </Link>
                  </div>

                  <div className="mt-4">
                    <DestinationHouseIllustration compact />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Regiões atendidas (estilo faixa horizontal limpa) */}
        <section className="border-t border-[var(--border-subtle)] bg-[var(--surface-canvas)] py-14">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-normal tracking-tight text-[var(--ink-primary)]">
                  Regiões atendidas
                </h2>
                <p className="mt-1 text-sm text-[var(--ink-muted)]">
                  Explore loteamentos no interior de São Paulo por região ou cidade.
                </p>
              </div>
              <Link
                href="/terrenos"
                className="text-sm font-medium text-[var(--ink-secondary)] hover:underline"
              >
                Ver todos os loteamentos
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {regions
                .filter((r) => r.active)
                .map((region) => {
                  const count = developments.filter(
                    (d) => d.isActive && d.regionId === region.id
                  ).length;
                  return (
                    <Link
                      key={region.id}
                      href={`/terrenos?regiao=${region.slug}`}
                      className="group rounded-[12px] border border-[var(--border-subtle)] bg-white p-4 transition-colors duration-200 hover:border-[var(--surface-strong)]"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                          {region.name}
                        </h3>
                        <span className="font-mono text-xs text-[var(--ink-muted)]">
                          {count}
                        </span>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--ink-muted)]">
                        {region.description}
                      </p>
                    </Link>
                  );
                })}
            </div>
          </div>
        </section>
      </main>

      <AppFooter />
    </div>
  );
}
