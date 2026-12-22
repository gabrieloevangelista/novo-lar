"use client";

import { Select } from "@/components/ui/CustomSelect";
import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle,
  Compass,
  HouseLine,
  MagnifyingGlass,
  MapPin,
  Rows,
  SlidersHorizontal,
  SquaresFour,
  WarningCircle,
} from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import { lookupViaCep, maskCepBR } from "@/lib/integrations";
import {
  LAND_STANDARD_LABELS,
  RESIDENTIAL_GROUPS,
  RESIDENTIAL_OPTIONS,
  type LandStandard,
  type ResidentialOption,
} from "@/lib/residentialCatalog";

export function Step03Land() {
  const { activeJourney, purchaseInterests, updateActiveJourney, goToStep } =
    usePlatform();
  const [selectedGroup, setSelectedGroup] = useState<string>("all");
  const [residentialSearch, setResidentialSearch] = useState("");
  const [showGroupFilters, setShowGroupFilters] = useState(true);
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [manualMode, setManualMode] = useState(false);
  const [cepLoading, setCepLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const land = activeJourney.land;
  const myInterests = purchaseInterests.filter(
    (item) => item.journeyId === activeJourney.id
  );

  const filteredResidentials = useMemo(() => {
    const q = residentialSearch.trim().toLowerCase();
    return RESIDENTIAL_OPTIONS.filter((item) => {
      if (selectedGroup !== "all" && item.group !== selectedGroup) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.groupLabel.toLowerCase().includes(q)
      );
    });
  }, [selectedGroup, residentialSearch]);

  const setOwnership = (
    status: "JA_POSSUI" | "INTERESSE_CATALOGO" | "EM_BUSCA_DE_TERRENO"
  ) => {
    setError(null);
    updateActiveJourney(
      (prev) => ({
        ...prev,
        land: {
          ...prev.land,
          ownershipStatus: status,
        },
      }),
      `Definiu situação do terreno: ${status}`
    );
  };

  const updateLandField = <K extends keyof typeof land>(
    key: K,
    value: (typeof land)[K]
  ) => {
    setError(null);
    updateActiveJourney((prev) => ({
      ...prev,
      land: {
        ...prev.land,
        [key]: value,
      },
    }));
  };

  const handleSelectResidential = (opt: ResidentialOption) => {
    setError(null);
    setManualMode(false);
    updateActiveJourney(
      (prev) => ({
        ...prev,
        land: {
          ...prev.land,
          condominiumName: opt.name,
          city: opt.city,
          state: opt.state,
          landStandard: opt.standard,
        },
      }),
      `Selecionou residencial: ${opt.name} (${opt.city}/${opt.state})`
    );
  };

  const handleCepChange = async (raw: string) => {
    const masked = maskCepBR(raw);
    updateLandField("cep", masked);

    const digits = masked.replace(/\D/g, "");
    if (digits.length === 8) {
      setCepLoading(true);
      const result = await lookupViaCep(digits);
      setCepLoading(false);
      if (result) {
        updateActiveJourney((prev) => ({
          ...prev,
          land: {
            ...prev.land,
            cep: masked,
            street: result.logradouro || prev.land.street,
            neighborhood: result.bairro || prev.land.neighborhood,
            city: result.localidade || prev.land.city,
            state: result.uf || prev.land.state,
          },
        }));
      }
    }
  };

  const handleContinue = () => {
    if (!land.ownershipStatus) {
      setError(
        "Escolha se você já possui terreno ou se deseja encontrar um lote no catálogo."
      );
      return;
    }

    if (land.ownershipStatus === "JA_POSSUI") {
      const hasResidential = Boolean(land.condominiumName.trim() && land.city.trim());
      const hasFullAddress = Boolean(
        land.street.trim() &&
          land.city.trim() &&
          land.state.trim() &&
          (land.noNumber || land.streetNumber.trim())
      );

      if (!hasResidential && !hasFullAddress) {
        setError(
          "Selecione seu residencial na lista ou informe o nome do loteamento e a cidade do terreno."
        );
        return;
      }
    }

    if (
      land.ownershipStatus === "EM_BUSCA_DE_TERRENO" &&
      !land.preferredRegion.trim()
    ) {
      setError(
        "Informe a região ou cidade preferida para continuar como cliente em busca de terreno."
      );
      return;
    }

    goToStep(4);
  };

  return (
    <section aria-labelledby="step-03-heading" className="space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <span className="text-xs font-medium text-[var(--ink-muted)]">
          Etapa 03 de 12
        </span>
        <h1
          id="step-03-heading"
          className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl"
        >
          Você já tem o terreno onde pretende construir seu lar?
        </h1>
        <p className="mt-2 max-w-[66ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
          Uma das primeiras decisões para realizar sua construção é definir onde seu lar será
          construído. Caso ainda não tenha um terreno, podemos ajudar você a encontrar opções em
          condomínios e loteamentos no interior.
        </p>
      </div>

      {/* Duas opções grandes e visuais */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div
          className={`flex flex-col justify-between rounded-xl border p-5 transition-all ${
            land.ownershipStatus === "JA_POSSUI"
              ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent-primary)]"
              : "border-[var(--border-subtle)] bg-white"
          }`}
        >
          <div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white">
              <HouseLine size={22} weight="bold" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-[var(--ink-primary)]">
              Sim, já tenho meu terreno
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Já comprei meu terreno e quero construir nele.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOwnership("JA_POSSUI")}
            className="mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--ink-primary)] px-4 py-2.5 text-xs font-bold tracking-wide uppercase text-white hover:bg-black"
          >
            <MapPin size={16} weight="bold" aria-hidden="true" />
            JÁ TENHO TERRENO
          </button>
        </div>

        <div
          className={`flex flex-col justify-between rounded-xl border p-5 transition-all ${
            land.ownershipStatus === "INTERESSE_CATALOGO" ||
            land.ownershipStatus === "EM_BUSCA_DE_TERRENO"
              ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent-primary)]"
              : "border-[var(--border-subtle)] bg-white"
          }`}
        >
          <div>
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--ink-primary)] text-white">
              <Compass size={22} weight="bold" aria-hidden="true" />
            </span>
            <h2 className="mt-4 text-lg font-bold text-[var(--ink-primary)]">
              Não, preciso comprar um terreno
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Ainda não tenho terreno e gostaria de conhecer oportunidades para comprar um lote e
              construir minha casa.
            </p>
          </div>
          <Link
            href="/terrenos"
            onClick={() => {
              if (!land.ownershipStatus) setOwnership("EM_BUSCA_DE_TERRENO");
            }}
            className="mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-bold tracking-wide uppercase text-white hover:bg-[var(--accent-hover)]"
          >
            <MagnifyingGlass size={16} weight="bold" aria-hidden="true" />
            QUERO ENCONTRAR MEU TERRENO
          </Link>
        </div>
      </div>

      {/* Formulário OPÇÃO A: Seletor de Residencial + Dados do Lote */}
      {land.ownershipStatus === "JA_POSSUI" && (
        <div className="space-y-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-[var(--ink-primary)]">
                  Selecione seu residencial ou loteamento
                </h2>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Filtre por grupo (Momentum, Padrão, Médio, Alto, Altíssimo ou Ultra Luxo) ou
                  busque pelo nome.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManualMode((v) => !v)}
                className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
              >
                {manualMode
                  ? "Voltar para a lista de residenciais"
                  : "Não está na lista? Digitar manualmente"}
              </button>
            </div>

            {!manualMode && (
              <div className="space-y-3">
                {/* Barra de busca + Toggle Filtros + Toggle Grade/Lista */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="min-w-[200px] flex-1">
                    <label htmlFor="res-search" className="sr-only">
                      Buscar residencial por nome ou cidade
                    </label>
                    <input
                      id="res-search"
                      type="text"
                      value={residentialSearch}
                      onChange={(e) => setResidentialSearch(e.target.value)}
                      placeholder="Buscar por nome do residencial ou cidade (ex: Ninho Verde, Riviera, Boa Vista, Itu)..."
                      className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-2 text-sm"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowGroupFilters((v) => !v)}
                    aria-expanded={showGroupFilters}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      showGroupFilters
                        ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                        : "border-[var(--border-strong)] bg-white text-[var(--ink-primary)]"
                    }`}
                  >
                    <SlidersHorizontal size={15} aria-hidden="true" />
                    <span>Filtros</span>
                  </button>

                  <div
                    role="group"
                    aria-label="Modo de exibição dos residenciais"
                    className="inline-flex overflow-hidden rounded-lg border border-[var(--border-strong)] bg-white"
                  >
                    <button
                      type="button"
                      onClick={() => setViewMode("grid")}
                      aria-pressed={viewMode === "grid"}
                      aria-label="Exibir em grade"
                      className={`inline-flex min-h-[40px] items-center gap-1.5 px-3 py-2 text-xs font-semibold transition-colors ${
                        viewMode === "grid"
                          ? "bg-[var(--ink-primary)] text-white"
                          : "text-[var(--ink-secondary)] hover:bg-[var(--surface-canvas)]"
                      }`}
                    >
                      <SquaresFour size={15} aria-hidden="true" />
                      <span className="hidden sm:inline">Grade</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("list")}
                      aria-pressed={viewMode === "list"}
                      aria-label="Exibir em lista"
                      className={`inline-flex min-h-[40px] items-center gap-1.5 border-l border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold transition-colors ${
                        viewMode === "list"
                          ? "bg-[var(--ink-primary)] text-white"
                          : "text-[var(--ink-secondary)] hover:bg-[var(--surface-canvas)]"
                      }`}
                    >
                      <Rows size={15} aria-hidden="true" />
                      <span className="hidden sm:inline">Lista</span>
                    </button>
                  </div>
                </div>

                {/* Filtros por grupo (toggleable) */}
                {showGroupFilters && (
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedGroup("all")}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        selectedGroup === "all"
                          ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                          : "border-[var(--border-subtle)] bg-white text-[var(--ink-secondary)] hover:border-[var(--ink-primary)]"
                      }`}
                    >
                      Todos ({RESIDENTIAL_OPTIONS.length})
                    </button>
                    {RESIDENTIAL_GROUPS.map((grp) => (
                      <button
                        key={grp.id}
                        type="button"
                        onClick={() => setSelectedGroup(grp.id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          selectedGroup === grp.id
                            ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                            : "border-[var(--border-subtle)] bg-white text-[var(--ink-secondary)] hover:border-[var(--ink-primary)]"
                        }`}
                      >
                        {grp.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Lista selecionável em Grade ou Lista */}
                <div
                  className={
                    viewMode === "grid"
                      ? "grid max-h-72 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2"
                      : "max-h-72 divide-y divide-[var(--border-subtle)] overflow-y-auto rounded-lg border border-[var(--border-subtle)] bg-white"
                  }
                >
                  {filteredResidentials.map((opt) => {
                    const isSelected = land.condominiumName === opt.name;
                    if (viewMode === "list") {
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectResidential(opt)}
                          aria-pressed={isSelected}
                          className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors ${
                            isSelected
                              ? "bg-[var(--accent-soft)]"
                              : "hover:bg-[var(--surface-canvas)]"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-bold text-[var(--ink-primary)]">
                              {opt.name}
                            </p>
                            {opt.highlight && (
                              <p className="truncate text-[11px] text-[var(--ink-muted)]">
                                {opt.highlight}
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-2 text-[11px]">
                            <span className="text-[var(--ink-secondary)]">
                              {opt.city}/{opt.state}
                            </span>
                            <span className="rounded bg-[var(--surface-subtle)] px-2 py-0.5 font-semibold text-[var(--ink-primary)]">
                              {opt.group === "momentum"
                                ? "Momentum"
                                : LAND_STANDARD_LABELS[opt.standard]}
                            </span>
                          </div>
                        </button>
                      );
                    }

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectResidential(opt)}
                        aria-pressed={isSelected}
                        className={`flex items-start justify-between gap-2 rounded-lg border p-3 text-left transition-colors ${
                          isSelected
                            ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent-primary)]"
                            : "border-[var(--border-subtle)] bg-white hover:border-[var(--border-strong)]"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[var(--ink-primary)]">
                            {opt.name}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                            {opt.city}/{opt.state}
                          </p>
                          {opt.highlight && (
                            <p className="mt-1 line-clamp-1 text-[10px] text-[var(--ink-muted)]">
                              {opt.highlight}
                            </p>
                          )}
                        </div>
                        <span className="shrink-0 rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--ink-muted)]">
                          {opt.group === "momentum"
                            ? "Momentum"
                            : LAND_STANDARD_LABELS[opt.standard]}
                        </span>
                      </button>
                    );
                  })}
                  {filteredResidentials.length === 0 && (
                    <div className="col-span-full rounded-lg border border-dashed border-[var(--border-strong)] bg-white p-4 text-center text-xs text-[var(--ink-secondary)]">
                      Nenhum residencial encontrado com esse termo.{" "}
                      <button
                        type="button"
                        onClick={() => setManualMode(true)}
                        className="font-semibold text-[var(--accent-primary)] underline"
                      >
                        Informar manualmente
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Dados do lote e padrão */}
          <div className="space-y-4 border-t border-[var(--border-subtle)] pt-5">
            <h3 className="text-sm font-bold text-[var(--ink-primary)]">
              Identificação do lote
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="land-condo"
                  className="mb-1 block text-xs font-semibold text-[var(--ink-primary)]"
                >
                  Nome do residencial ou loteamento <span className="text-red-700">*</span>
                </label>
                <input
                  id="land-condo"
                  type="text"
                  value={land.condominiumName}
                  onChange={(e) => updateLandField("condominiumName", e.target.value)}
                  placeholder="Selecione acima ou digite o nome do residencial"
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="land-standard"
                  className="mb-1 block text-xs font-semibold text-[var(--ink-primary)]"
                >
                  Padrão do loteamento
                </label>
                <Select
                  id="land-standard"
                  value={land.landStandard || ""}
                  onChange={(e) =>
                    updateLandField("landStandard", e.target.value as LandStandard | "")
                  }
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm"
                >
                  <option value="">Selecione o padrão</option>
                  {(Object.keys(LAND_STANDARD_LABELS) as LandStandard[]).map((std) => (
                    <option key={std} value={std}>
                      {LAND_STANDARD_LABELS[std]}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <label
                  htmlFor="land-city"
                  className="mb-1 block text-xs font-semibold text-[var(--ink-primary)]"
                >
                  Cidade <span className="text-red-700">*</span>
                </label>
                <input
                  id="land-city"
                  type="text"
                  value={land.city}
                  onChange={(e) => updateLandField("city", e.target.value)}
                  placeholder="Ex: Itu, Atibaia, Pardinho..."
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="land-state"
                  className="mb-1 block text-xs font-semibold text-[var(--ink-primary)]"
                >
                  Estado
                </label>
                <input
                  id="land-state"
                  type="text"
                  maxLength={2}
                  value={land.state}
                  onChange={(e) => updateLandField("state", e.target.value.toUpperCase())}
                  placeholder="SP"
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm uppercase"
                />
              </div>
              <div>
                <label
                  htmlFor="land-area"
                  className="mb-1 block text-xs font-semibold text-[var(--ink-primary)]"
                >
                  Área total (m²)
                </label>
                <input
                  id="land-area"
                  type="number"
                  min={0}
                  value={land.totalAreaM2 ?? ""}
                  onChange={(e) =>
                    updateLandField(
                      "totalAreaM2",
                      e.target.value ? Number(e.target.value) : null
                    )
                  }
                  placeholder="Ex: 450"
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="land-block"
                  className="mb-1 block text-xs font-semibold text-[var(--ink-primary)]"
                >
                  Quadra
                </label>
                <input
                  id="land-block"
                  type="text"
                  value={land.block}
                  onChange={(e) => updateLandField("block", e.target.value)}
                  placeholder="Ex: Q-04"
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="land-lot"
                  className="mb-1 block text-xs font-semibold text-[var(--ink-primary)]"
                >
                  Lote
                </label>
                <input
                  id="land-lot"
                  type="text"
                  value={land.lotNumber}
                  onChange={(e) => updateLandField("lotNumber", e.target.value)}
                  placeholder="Ex: L-12"
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label
                  htmlFor="land-cep"
                  className="mb-1 block text-xs font-semibold text-[var(--ink-primary)]"
                >
                  CEP (opcional)
                </label>
                <input
                  id="land-cep"
                  type="text"
                  value={land.cep}
                  onChange={(e) => void handleCepChange(e.target.value)}
                  placeholder="00000-000"
                  className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm"
                />
                {cepLoading && (
                  <p className="mt-1 text-[11px] text-[var(--ink-muted)]">Buscando endereço...</p>
                )}
              </div>
            </div>

            <details className="rounded-lg border border-[var(--border-subtle)] bg-white p-3.5">
              <summary className="text-xs font-semibold text-[var(--ink-secondary)]">
                Endereço complementar (opcional: rua, número e bairro)
              </summary>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label htmlFor="land-street" className="mb-1 block text-xs font-semibold">
                    Rua / Alameda
                  </label>
                  <input
                    id="land-street"
                    type="text"
                    value={land.street}
                    onChange={(e) => updateLandField("street", e.target.value)}
                    placeholder="Rua, Avenida, Alameda..."
                    className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="land-number" className="mb-1 block text-xs font-semibold">
                    Número
                  </label>
                  <input
                    id="land-number"
                    type="text"
                    disabled={land.noNumber}
                    value={land.noNumber ? "" : land.streetNumber}
                    onChange={(e) => updateLandField("streetNumber", e.target.value)}
                    placeholder={land.noNumber ? "Sem número" : "Ex: 120"}
                    className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-2 text-sm disabled:bg-slate-100"
                  />
                  <label className="mt-1.5 flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                    <input
                      type="checkbox"
                      checked={land.noNumber}
                      onChange={(e) => updateLandField("noNumber", e.target.checked)}
                      className="h-4 w-4 rounded accent-[var(--accent-primary)]"
                    />
                    Sem número
                  </label>
                </div>
                <div>
                  <label htmlFor="land-neighborhood" className="mb-1 block text-xs font-semibold">
                    Bairro
                  </label>
                  <input
                    id="land-neighborhood"
                    type="text"
                    value={land.neighborhood}
                    onChange={(e) => updateLandField("neighborhood", e.target.value)}
                    placeholder="Bairro"
                    className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="land-complement" className="mb-1 block text-xs font-semibold">
                    Complemento
                  </label>
                  <input
                    id="land-complement"
                    type="text"
                    value={land.complement}
                    onChange={(e) => updateLandField("complement", e.target.value)}
                    placeholder="Opcional"
                    className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
            </details>
          </div>
        </div>
      )}

      {/* Resumo quando cliente veio do Catálogo ou está Em Busca de Terreno */}
      {(land.ownershipStatus === "INTERESSE_CATALOGO" ||
        land.ownershipStatus === "EM_BUSCA_DE_TERRENO") && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm">
          <div className="flex items-start gap-3">
            <WarningCircle
              size={20}
              weight="fill"
              className="mt-0.5 shrink-0 text-amber-700"
              aria-hidden="true"
            />
            <div className="space-y-2">
              <p className="font-bold text-amber-950">
                {land.ownershipStatus === "INTERESSE_CATALOGO"
                  ? "Interesse registrado no catálogo de terrenos (terreno ainda não adquirido)"
                  : "Situação registrada: EM BUSCA DE TERRENO"}
              </p>
              <p className="text-xs leading-relaxed text-amber-900">
                Você já pode avançar para a Etapa 04 (Projetos). O mapa continuará indicando que a
                definição final do terreno está pendente, pois a solicitação de informações não
                equivale à compra concluída.
              </p>

              {myInterests.length > 0 && (
                <div className="pt-1">
                  <p className="text-xs font-semibold text-amber-950">
                    Empreendimentos com atendimento solicitado:
                  </p>
                  <ul className="mt-1 space-y-1 text-xs text-amber-900">
                    {myInterests.map((item) => (
                      <li key={item.id} className="flex items-center gap-1.5">
                        <CheckCircle size={14} weight="fill" aria-hidden="true" />
                        <span>
                          {item.developmentName}
                          {item.lotLabel ? ` (${item.lotLabel})` : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="pt-2">
                <Link
                  href="/terrenos"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-amber-900 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-950"
                >
                  Abrir Catálogo de Terrenos e Loteamentos
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[var(--border-subtle)] pt-5 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={() => goToStep(2)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[var(--border-strong)] bg-white px-5 py-2.5 text-sm font-semibold text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Voltar
        </button>

        <button
          type="button"
          onClick={handleContinue}
          className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-[var(--accent-primary)] px-7 py-3 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
        >
          Continuar para projetos
        </button>
      </div>
    </section>
  );
}
