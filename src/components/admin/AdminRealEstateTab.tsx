"use client";

import { Select } from "@/components/ui/CustomSelect";
import React, { useState } from "react";
import { CheckCircle, DownloadSimple, Plus, Trash, UploadSimple } from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import {
  COMMERCIAL_STATUS_LABELS,
  DEVELOPMENT_TYPE_LABELS,
  INFRASTRUCTURE_OPTIONS,
  LOT_AVAILABILITY_LABELS,
} from "@/lib/seedData";
import { formatCurrencyBRL, formatDateBR, slugify } from "@/lib/integrations";
import type {
  CommercialStatus,
  Development,
  DevelopmentType,
  Lot,
  LotAvailability,
} from "@/types/platform";

export function AdminRealEstateTab() {
  const {
    regions,
    developments,
    lots,
    realEstatePartners,
    upsertRegion,
    upsertDevelopment,
    deleteDevelopment,
    upsertLot,
    deleteLot,
  } = usePlatform();

  // Nova Região/Cidade (Seção 6.2: sem precisar modificar código)
  const [newRegionName, setNewRegionName] = useState("");
  const [newRegionCities, setNewRegionCities] = useState("");

  // Empreendimento selecionado para editar ou criar
  const [editingDev, setEditingDev] = useState<Development | null>(null);
  const [selectedDevForLots, setSelectedDevForLots] = useState<string>(
    developments[0]?.id || ""
  );

  // Novo Lote
  const [lotBlock, setLotBlock] = useState("");
  const [lotNum, setLotNum] = useState("");
  const [lotArea, setLotArea] = useState("");
  const [lotPrice, setLotPrice] = useState("");
  const [lotTopo, setLotTopo] = useState("Plano");
  const [lotAvail, setLotAvail] = useState<LotAvailability>("disponivel");
  const [bulkImportMsg, setBulkImportMsg] = useState<string | null>(null);

  const handleDownloadDevCsvTemplate = () => {
    const csv = [
      "nome;cidade;estado;incorporadora;padrao;metragem_min;metragem_max;site_oficial;whatsapp_comercial",
      "Residencial Exemplo;Itu;SP;Cyrela;alto;450;900;https://exemplo.com.br;(11) 99999-0000",
    ].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "modelo-empreendimentos-novo-lar.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleBulkDevCsvUpload = async (file: File | undefined) => {
    if (!file) return;
    const raw = (await file.text()).replace(/^\uFEFF/, "");
    const lines = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length <= 1) {
      setBulkImportMsg("A planilha precisa conter cabeçalho e ao menos 1 empreendimento.");
      return;
    }
    const sep = lines[0].includes(";") ? ";" : ",";
    const now = new Date().toISOString();
    let count = 0;

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(sep).map((c) => c.trim().replace(/^"|"$/g, ""));
      const [name, city, state, developerName, rawStd, minM2, maxM2, website, whatsapp] = cols;
      if (!name || !city) continue;
      const stdNormalized = (rawStd || "").toLowerCase();
      const landStandard: Development["landStandard"] =
        stdNormalized === "ultra_luxo" ||
        stdNormalized === "altissimo" ||
        stdNormalized === "alto" ||
        stdNormalized === "medio" ||
        stdNormalized === "padrao"
          ? stdNormalized
          : "alto";

      const matchedRegion =
        regions.find((r) =>
          r.cities.some((c) => c.toLowerCase() === city.toLowerCase())
        ) || regions[0];

      upsertDevelopment({
        id: `dev-csv-${Date.now()}-${i}`,
        slug: slugify(`${name}-${city}`),
        name,
        description: `Empreendimento residencial em ${city}/${state || "SP"} por ${developerName || "Loteadora parceira"}.`,
        regionId: matchedRegion?.id || "reg-itu",
        city,
        state: state || "SP",
        address: `${city}, ${state || "SP"}`,
        distanceFromSpKm: null,
        highwayAccess: [],
        developerName: developerName || "A confirmar",
        commercialContactName: "Corretor Responsável",
        commercialPhone: whatsapp || "",
        commercialWhatsapp: whatsapp || "",
        website: website || undefined,
        developmentType: "condominio_fechado",
        landStandard,
        commercialStatus: "em_comercializacao",
        priceConfirmed: false,
        startingPrice: null,
        minLotAreaM2: minM2 ? Number(minM2) || null : null,
        maxLotAreaM2: maxM2 ? Number(maxM2) || null : null,
        paymentConditions: [],
        paymentSummary: "Condições comerciais sob consulta.",
        infrastructure: ["Portaria", "Segurança", "Áreas verdes", "Água e energia"],
        referencePoints: [city],
        documentationReference: "Importado via planilha administrativa.",
        galleryImages: [],
        videoUrls: [],
        isFeaturedLaunch: false,
        isActive: true,
        lastCommercialUpdate: now,
      });
      count++;
    }

    setBulkImportMsg(
      count > 0
        ? `${count} empreendimento(s) importado(s) com sucesso pela planilha.`
        : "Nenhuma linha válida encontrada (preencha ao menos nome e cidade)."
    );
  };

  const startNewDevelopment = () => {
    const now = new Date().toISOString();
    setEditingDev({
      id: `dev-${Date.now()}`,
      slug: "",
      name: "",
      description: "",
      regionId: regions[0]?.id || "",
      city: "",
      state: "SP",
      address: "",
      distanceFromSpKm: null,
      highwayAccess: [],
      developerName: "",
      commercialContactName: "",
      commercialPhone: "",
      commercialWhatsapp: "",
      developmentType: "condominio_fechado",
      commercialStatus: "sob_consulta",
      priceConfirmed: false,
      startingPrice: null,
      minLotAreaM2: null,
      maxLotAreaM2: null,
      paymentConditions: [],
      paymentSummary: "Condições comerciais sob consulta.",
      infrastructure: ["Portaria", "Segurança", "Água e energia"],
      referencePoints: [],
      documentationReference: "",
      galleryImages: [],
      videoUrls: [],
      isFeaturedLaunch: false,
      isActive: true,
      lastCommercialUpdate: now,
    });
  };

  const handleSaveDevelopment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDev || !editingDev.name.trim() || !editingDev.city.trim()) return;
    upsertDevelopment({
      ...editingDev,
      slug: editingDev.slug.trim() || slugify(editingDev.name),
    });
    setEditingDev(null);
  };

  const handleAddRegion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRegionName.trim()) return;
    upsertRegion({
      id: `reg-${Date.now()}`,
      slug: slugify(newRegionName),
      name: newRegionName.trim(),
      description: `Empreendimentos e terrenos na região de ${newRegionName.trim()}.`,
      cities: newRegionCities
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean),
      isPriority: false,
      displayOrder: regions.length + 1,
      active: true,
    });
    setNewRegionName("");
    setNewRegionCities("");
  };

  const handleAddLot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDevForLots || !lotBlock.trim() || !lotNum.trim() || !lotArea) return;
    const newLot: Lot = {
      id: `lot-${Date.now()}`,
      developmentId: selectedDevForLots,
      block: lotBlock.trim(),
      lotNumber: lotNum.trim(),
      areaM2: Number(lotArea),
      topography: lotTopo,
      internalLocation: "",
      price: lotPrice ? Number(lotPrice) : null,
      downPayment: null,
      installmentSummary: "Consultar condições com a loteadora",
      condoFee: null,
      iptuAnnual: null,
      availability: lotAvail,
      lastUpdatedAt: new Date().toISOString(),
    };
    upsertLot(newLot);
    setLotBlock("");
    setLotNum("");
    setLotArea("");
    setLotPrice("");
  };

  const lotsOfSelected = lots.filter((l) => l.developmentId === selectedDevForLots);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onClick={startNewDevelopment}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-bold uppercase text-white transition hover:opacity-95"
        >
          <Plus size={15} weight="bold" aria-hidden="true" />
          Novo Empreendimento
        </button>
        <button
          type="button"
          onClick={handleDownloadDevCsvTemplate}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[#182932]"
        >
          <DownloadSimple size={15} aria-hidden="true" />
          Modelo (.csv)
        </button>
        <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#182932] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#101d24]">
          <UploadSimple size={15} aria-hidden="true" />
          <span>Importar em massa (.csv)</span>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => {
              void handleBulkDevCsvUpload(e.target.files?.[0]);
              e.target.value = "";
            }}
            className="sr-only"
          />
        </label>
      </div>

      {bulkImportMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
        >
          <CheckCircle size={16} weight="fill" aria-hidden="true" />
          <span>{bulkImportMsg}</span>
        </div>
      )}

      {/* Formulário de Empreendimento */}
      {editingDev && (
        <form
          onSubmit={handleSaveDevelopment}
          className="space-y-4 rounded-2xl border border-[var(--accent-primary)] bg-white p-5"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <h3 className="text-sm font-bold text-[var(--ink-primary)]">
              {editingDev.name ? `Editando: ${editingDev.name}` : "Cadastrar Novo Empreendimento"}
            </h3>
            <button
              type="button"
              onClick={() => setEditingDev(null)}
              className="text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              Cancelar
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              required
              type="text"
              value={editingDev.name}
              onChange={(e) => setEditingDev({ ...editingDev, name: e.target.value })}
              placeholder="Nome do empreendimento *"
              className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
            />
            <Select
              value={editingDev.regionId}
              onChange={(e) => setEditingDev({ ...editingDev, regionId: e.target.value })}
              className="rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2 text-xs"
            >
              {regions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </Select>
            <input
              required
              type="text"
              value={editingDev.city}
              onChange={(e) => setEditingDev({ ...editingDev, city: e.target.value })}
              placeholder="Cidade *"
              className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
            />
            <Select
              value={editingDev.developmentType}
              onChange={(e) =>
                setEditingDev({
                  ...editingDev,
                  developmentType: e.target.value as DevelopmentType,
                })
              }
              className="rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2 text-xs"
            >
              {Object.entries(DEVELOPMENT_TYPE_LABELS).map(([k, lbl]) => (
                <option key={k} value={k}>
                  {lbl}
                </option>
              ))}
            </Select>
            <Select
              value={editingDev.commercialStatus}
              onChange={(e) =>
                setEditingDev({
                  ...editingDev,
                  commercialStatus: e.target.value as CommercialStatus,
                })
              }
              className="rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2 text-xs"
            >
              {Object.entries(COMMERCIAL_STATUS_LABELS).map(([k, lbl]) => (
                <option key={k} value={k}>
                  {lbl}
                </option>
              ))}
            </Select>
            <input
              type="text"
              value={editingDev.developerName}
              onChange={(e) => setEditingDev({ ...editingDev, developerName: e.target.value })}
              placeholder="Construtora ou loteadora"
              className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
            />
            <input
              type="number"
              min={0}
              value={editingDev.startingPrice ?? ""}
              onChange={(e) =>
                setEditingDev({
                  ...editingDev,
                  startingPrice: e.target.value ? Number(e.target.value) : null,
                  priceConfirmed: Boolean(e.target.value),
                })
              }
              placeholder="Valor confirmado a partir de (R$)"
              className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
            />
            <Select
              value={editingDev.landStandard || "medio"}
              onChange={(e) =>
                setEditingDev({
                  ...editingDev,
                  landStandard: e.target.value as Development["landStandard"],
                })
              }
              className="rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2 text-xs"
            >
              <option value="padrao">Padrão</option>
              <option value="medio">Médio Padrão</option>
              <option value="alto">Alto Padrão</option>
              <option value="altissimo">Altíssimo Padrão</option>
              <option value="ultra_luxo">Ultra Luxo</option>
            </Select>
            <input
              type="number"
              min={0}
              value={editingDev.minLotAreaM2 ?? ""}
              onChange={(e) =>
                setEditingDev({
                  ...editingDev,
                  minLotAreaM2: e.target.value ? Number(e.target.value) : null,
                })
              }
              placeholder="Metragem mínima (m²)"
              className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
            />
            <input
              type="number"
              min={0}
              value={editingDev.maxLotAreaM2 ?? ""}
              onChange={(e) =>
                setEditingDev({
                  ...editingDev,
                  maxLotAreaM2: e.target.value ? Number(e.target.value) : null,
                })
              }
              placeholder="Metragem máxima (m²)"
              className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
            />
            <input
              type="url"
              value={editingDev.coverImageUrl || ""}
              onChange={(e) => setEditingDev({ ...editingDev, coverImageUrl: e.target.value })}
              placeholder="URL da foto real (opcional)"
              className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
            />
            <input
              type="url"
              value={editingDev.website || ""}
              onChange={(e) => setEditingDev({ ...editingDev, website: e.target.value })}
              placeholder="Site oficial do empreendimento (https://...)"
              className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
            />
            <input
              type="number"
              step="0.1"
              min="1"
              max="5"
              value={editingDev.googleRating ?? ""}
              onChange={(e) =>
                setEditingDev({
                  ...editingDev,
                  googleRating: e.target.value ? Number(e.target.value) : null,
                })
              }
              placeholder="Nota Google (ex: 4.7)"
              className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
            />
            <Select
              value={editingDev.partnerId || ""}
              onChange={(e) =>
                setEditingDev({ ...editingDev, partnerId: e.target.value || undefined })
              }
              className="rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2 text-xs"
            >
              <option value="">Vincular corretor / parceiro...</option>
              {realEstatePartners.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.company})
                </option>
              ))}
            </Select>
            <input
              type="text"
              value={editingDev.commercialWhatsapp}
              onChange={(e) =>
                setEditingDev({ ...editingDev, commercialWhatsapp: e.target.value })
              }
              placeholder="WhatsApp do corretor responsável"
              className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
            />
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={editingDev.isActive}
                  onChange={(e) => setEditingDev({ ...editingDev, isActive: e.target.checked })}
                />
                Ativo
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={Boolean(editingDev.isNew)}
                  onChange={(e) => setEditingDev({ ...editingDev, isNew: e.target.checked })}
                />
                Label NOVO
              </label>
            </div>
          </div>

          <textarea
            rows={2}
            value={editingDev.description}
            onChange={(e) => setEditingDev({ ...editingDev, description: e.target.value })}
            placeholder="Descrição comercial do empreendimento..."
            className="w-full rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />

          <div className="flex flex-wrap gap-1.5">
            {INFRASTRUCTURE_OPTIONS.map((inf) => {
              const has = editingDev.infrastructure.includes(inf);
              return (
                <button
                  key={inf}
                  type="button"
                  onClick={() =>
                    setEditingDev({
                      ...editingDev,
                      infrastructure: has
                        ? editingDev.infrastructure.filter((x) => x !== inf)
                        : [...editingDev.infrastructure, inf],
                    })
                  }
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                    has
                      ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                      : "border-[var(--border-subtle)] bg-white text-[var(--ink-secondary)]"
                  }`}
                >
                  {inf}
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            className="min-h-[42px] rounded-xl bg-[var(--accent-primary)] px-6 py-2 text-xs font-bold uppercase text-white"
          >
            Salvar Empreendimento
          </button>
        </form>
      )}

      {/* Lista de Empreendimentos */}
      <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-white">
        <table className="w-full min-w-[780px] text-left text-xs">
          <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--ink-muted)]">
            <tr>
              <th className="px-4 py-3">Empreendimento</th>
              <th className="px-3 py-3">Cidade</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Preço Confirmado</th>
              <th className="px-3 py-3">Atualização</th>
              <th className="px-3 py-3">Anúncio</th>
              <th className="px-3 py-3">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-subtle)]">
            {developments.map((d) => (
              <tr key={d.id}>
                <td className="px-4 py-3 font-bold text-[var(--ink-primary)]">{d.name}</td>
                <td className="px-3 py-3">{d.city}/{d.state}</td>
                <td className="px-3 py-3">{COMMERCIAL_STATUS_LABELS[d.commercialStatus]}</td>
                <td className="px-3 py-3">
                  {d.priceConfirmed && d.startingPrice
                    ? formatCurrencyBRL(d.startingPrice)
                    : "Sob consulta"}
                </td>
                <td className="px-3 py-3 font-mono text-[11px]">
                  {formatDateBR(d.lastCommercialUpdate)}
                </td>
                <td className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => upsertDevelopment({ ...d, isActive: !d.isActive })}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      d.isActive
                        ? "bg-[var(--status-done-bg)] text-[var(--status-done)]"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {d.isActive ? "Ativo" : "Inativo"}
                  </button>
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingDev(d)}
                      className="font-semibold text-[var(--accent-primary)] hover:underline"
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteDevelopment(d.id)}
                      aria-label={`Excluir ${d.name}`}
                      className="text-[var(--ink-muted)] hover:text-red-700"
                    >
                      <Trash size={14} aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Cadastro de Lotes Individuais (Seção 18.2) */}
      <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-[var(--ink-primary)]">
            Cadastro de Lotes Individuais
          </h3>
          <Select
            aria-label="Selecionar empreendimento para gerenciar lotes"
            value={selectedDevForLots}
            onChange={(e) => setSelectedDevForLots(e.target.value)}
            className="rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2 text-xs font-semibold"
          >
            {developments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.city})
              </option>
            ))}
          </Select>
        </div>

        <form onSubmit={handleAddLot} className="grid grid-cols-2 gap-2.5 sm:grid-cols-6">
          <input
            required
            type="text"
            value={lotBlock}
            onChange={(e) => setLotBlock(e.target.value)}
            placeholder="Quadra *"
            className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />
          <input
            required
            type="text"
            value={lotNum}
            onChange={(e) => setLotNum(e.target.value)}
            placeholder="Lote *"
            className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />
          <input
            required
            type="number"
            min={0}
            value={lotArea}
            onChange={(e) => setLotArea(e.target.value)}
            placeholder="Área m² *"
            className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />
          <input
            type="number"
            min={0}
            value={lotPrice}
            onChange={(e) => setLotPrice(e.target.value)}
            placeholder="Valor (R$)"
            className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />
          <Select
            value={lotAvail}
            onChange={(e) => setLotAvail(e.target.value as LotAvailability)}
            className="rounded-lg border border-[var(--border-strong)] bg-white px-2.5 py-2 text-xs"
          >
            {Object.entries(LOT_AVAILABILITY_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </Select>
          <button
            type="submit"
            className="rounded-lg bg-[var(--ink-primary)] px-3 py-2 text-xs font-bold text-white"
          >
            + Adicionar Lote
          </button>
        </form>

        {lotsOfSelected.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--ink-muted)]">
                  <th className="py-2">Quadra / Lote</th>
                  <th className="py-2">Área</th>
                  <th className="py-2">Valor</th>
                  <th className="py-2">Disponibilidade</th>
                  <th className="py-2">Excluir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {lotsOfSelected.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2 font-bold">Q-{l.block} / L-{l.lotNumber}</td>
                    <td className="py-2 font-mono">{l.areaM2} m²</td>
                    <td className="py-2">{formatCurrencyBRL(l.price)}</td>
                    <td className="py-2">
                      <Select
                        value={l.availability}
                        onChange={(e) =>
                          upsertLot({ ...l, availability: e.target.value as LotAvailability })
                        }
                        className="rounded-md border border-[var(--border-strong)] bg-white px-2 py-1 text-xs"
                      >
                        {Object.entries(LOT_AVAILABILITY_LABELS).map(([k, lbl]) => (
                          <option key={k} value={k}>
                            {lbl}
                          </option>
                        ))}
                      </Select>
                    </td>
                    <td className="py-2">
                      <button
                        type="button"
                        onClick={() => deleteLot(l.id)}
                        className="text-[var(--ink-muted)] hover:text-red-700"
                      >
                        <Trash size={14} aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Adicionar Nova Região / Cidades dinamicamente */}
      <form
        onSubmit={handleAddRegion}
        className="flex flex-wrap items-end gap-3 rounded-xl border border-[var(--border-subtle)] bg-white p-5"
      >
        <div className="min-w-[200px] flex-1">
          <label className="mb-1 block text-xs font-semibold">
            Adicionar nova região (sem alterar código)
          </label>
          <input
            type="text"
            value={newRegionName}
            onChange={(e) => setNewRegionName(e.target.value)}
            placeholder="Ex: Campinas e Região"
            className="w-full rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />
        </div>
        <div className="min-w-[200px] flex-1">
          <label className="mb-1 block text-xs font-semibold">
            Cidades atendidas (separadas por vírgula)
          </label>
          <input
            type="text"
            value={newRegionCities}
            onChange={(e) => setNewRegionCities(e.target.value)}
            placeholder="Ex: Campinas, Valinhos, Vinhedo"
            className="w-full rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />
        </div>
        <button
          type="submit"
          className="min-h-[38px] rounded-lg bg-[var(--ink-primary)] px-4 py-2 text-xs font-bold text-white"
        >
          Adicionar Região
        </button>
      </form>
    </div>
  );
}
