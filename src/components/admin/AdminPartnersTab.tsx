"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle,
  DownloadSimple,
  PencilSimple,
  Plus,
  Trash,
  UploadSimple,
} from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import type {
  FinancialConsultant,
  RealEstatePartner,
  TechnicalPartner,
} from "@/types/platform";

type UnifiedPartnerCategory =
  | "arquitetura"
  | "engenharia"
  | "assessoria_capital"
  | "construtor"
  | "imobiliario";

const CATEGORY_META: Record<
  UnifiedPartnerCategory,
  { label: string; stageHint: string; badgeClass: string }
> = {
  arquitetura: {
    label: "Escritório de Arquitetura",
    stageHint: "Etapa 04",
    badgeClass: "bg-[#182932]/10 text-[#182932]",
  },
  engenharia: {
    label: "Engenharia & Projetos",
    stageHint: "Etapa 04",
    badgeClass: "bg-sky-50 text-sky-800",
  },
  assessoria_capital: {
    label: "Assessoria de Capital",
    stageHint: "Etapa 02",
    badgeClass: "bg-emerald-50 text-emerald-800",
  },
  construtor: {
    label: "Construtor / Construtora",
    stageHint: "Etapa 12",
    badgeClass: "bg-amber-50 text-amber-800",
  },
  imobiliario: {
    label: "Imobiliário (Terrenos)",
    stageHint: "Etapa 03",
    badgeClass: "bg-slate-100 text-slate-700",
  },
};

interface UnifiedRow {
  id: string;
  source: "real_estate" | "financial" | "technical";
  category: UnifiedPartnerCategory;
  name: string;
  company: string;
  detail: string;
  whatsapp: string;
  emailOrLink: string;
  active: boolean;
}

function parseCsvRows(text: string): string[][] {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];
  const delimiter = lines[0].includes(";") ? ";" : ",";
  return lines.map((line) =>
    line.split(delimiter).map((cell) => cell.trim().replace(/^"|"$/g, ""))
  );
}

function mapCategoryFromCsv(raw: string): UnifiedPartnerCategory {
  const v = raw.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (v.includes("arquitet")) return "arquitetura";
  if (v.includes("engenh") || v.includes("projet")) return "engenharia";
  if (v.includes("capital") || v.includes("financ") || v.includes("credit")) {
    return "assessoria_capital";
  }
  if (v.includes("constr")) return "construtor";
  return "imobiliario";
}

export function AdminPartnersTab() {
  const {
    realEstatePartners,
    financialConsultants,
    technicalPartners,
    upsertRealEstatePartner,
    deleteRealEstatePartner,
    upsertFinancialConsultant,
    deleteFinancialConsultant,
    upsertTechnicalPartner,
    deleteTechnicalPartner,
  } = usePlatform();

  // Formulário unificado (serve para criar e editar)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingSource, setEditingSource] = useState<UnifiedRow["source"] | null>(null);
  const [category, setCategory] = useState<UnifiedPartnerCategory>("arquitetura");
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [subType, setSubType] = useState<string>("Arquiteto");
  const [whatsapp, setWhatsapp] = useState("");
  const [emailOrLink, setEmailOrLink] = useState("");

  // Filtros e importação em massa
  const [filterCat, setFilterCat] = useState<UnifiedPartnerCategory | "all">("all");
  const [search, setSearch] = useState("");
  const [bulkStatus, setBulkStatus] = useState<string | null>(null);

  const unifiedRows = useMemo<UnifiedRow[]>(() => {
    const list: UnifiedRow[] = [];

    for (const p of realEstatePartners) {
      list.push({
        id: p.id,
        source: "real_estate",
        category: "imobiliario",
        name: p.name,
        company: p.company,
        detail: p.partnerType,
        whatsapp: p.whatsapp,
        emailOrLink: p.email,
        active: p.active,
      });
    }

    for (const c of financialConsultants) {
      list.push({
        id: c.id,
        source: "financial",
        category: "assessoria_capital",
        name: c.name,
        company: c.company,
        detail: c.specialty,
        whatsapp: c.whatsapp,
        emailOrLink: c.contactLink || "",
        active: c.active,
      });
    }

    for (const t of technicalPartners) {
      const cat: UnifiedPartnerCategory =
        t.specialty === "Construtor / Construtora"
          ? "construtor"
          : t.specialty === "Arquiteto" || t.specialty === "Designer de Interiores"
            ? "arquitetura"
            : "engenharia";
      list.push({
        id: t.id,
        source: "technical",
        category: cat,
        name: t.name,
        company: "",
        detail: t.specialty,
        whatsapp: t.whatsapp,
        emailOrLink: t.portfolioUrl || "",
        active: t.active,
      });
    }

    return list;
  }, [realEstatePartners, financialConsultants, technicalPartners]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return unifiedRows.filter((row) => {
      if (filterCat !== "all" && row.category !== filterCat) return false;
      if (q) {
        const hay = `${row.name} ${row.company} ${row.detail} ${row.whatsapp}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [unifiedRows, filterCat, search]);

  const resetForm = () => {
    setEditingId(null);
    setEditingSource(null);
    setName("");
    setCompany("");
    setWhatsapp("");
    setEmailOrLink("");
  };

  const persistPartner = (payload: {
    id?: string;
    category: UnifiedPartnerCategory;
    name: string;
    company: string;
    detail: string;
    whatsapp: string;
    emailOrLink: string;
  }) => {
    const nowId = payload.id || `${payload.category}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;

    if (payload.category === "imobiliario") {
      const validTypes: RealEstatePartner["partnerType"][] = [
        "corretor",
        "imobiliaria",
        "loteadora",
        "incorporadora",
        "consultor_comercial",
      ];
      const partnerType = validTypes.includes(payload.detail as RealEstatePartner["partnerType"])
        ? (payload.detail as RealEstatePartner["partnerType"])
        : "corretor";
      upsertRealEstatePartner({
        id: nowId,
        name: payload.name,
        company: payload.company,
        partnerType,
        phone: payload.whatsapp,
        whatsapp: payload.whatsapp,
        email: payload.emailOrLink,
        linkedDevelopmentIds: [],
        servedRegions: [],
        active: true,
      });
      return;
    }

    if (payload.category === "assessoria_capital") {
      const record: FinancialConsultant = {
        id: nowId,
        name: payload.name,
        company: payload.company,
        specialty: payload.detail || "Assessoria de Capital para Construção",
        bio: "",
        whatsapp: payload.whatsapp,
        contactLink: payload.emailOrLink || undefined,
        active: true,
      };
      upsertFinancialConsultant(record);
      return;
    }

    const specialty: TechnicalPartner["specialty"] =
      payload.category === "construtor"
        ? "Construtor / Construtora"
        : payload.category === "arquitetura"
          ? payload.detail === "Designer de Interiores"
            ? "Designer de Interiores"
            : "Arquiteto"
          : payload.detail === "Projetista Hidráulico"
            ? "Projetista Hidráulico"
            : payload.detail === "Projetista Elétrico"
              ? "Projetista Elétrico"
              : "Engenheiro Estrutural";

    upsertTechnicalPartner({
      id: nowId,
      name: payload.company ? `${payload.name} (${payload.company})` : payload.name,
      specialty,
      presentation: "",
      portfolioUrl: payload.emailOrLink || undefined,
      whatsapp: payload.whatsapp,
      active: true,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !whatsapp.trim()) return;

    // Se mudou de categoria durante edição, remove o registro antigo
    if (editingId && editingSource) {
      const targetSource =
        category === "imobiliario"
          ? "real_estate"
          : category === "assessoria_capital"
            ? "financial"
            : "technical";
      if (targetSource !== editingSource) {
        if (editingSource === "real_estate") deleteRealEstatePartner(editingId);
        if (editingSource === "financial") deleteFinancialConsultant(editingId);
        if (editingSource === "technical") deleteTechnicalPartner(editingId);
      }
    }

    persistPartner({
      id: editingId || undefined,
      category,
      name: name.trim(),
      company: company.trim(),
      detail: subType.trim(),
      whatsapp: whatsapp.trim(),
      emailOrLink: emailOrLink.trim(),
    });
    resetForm();
  };

  const handleEdit = (row: UnifiedRow) => {
    setEditingId(row.id);
    setEditingSource(row.source);
    setCategory(row.category);
    setName(row.name);
    setCompany(row.company);
    setSubType(row.detail);
    setWhatsapp(row.whatsapp);
    setEmailOrLink(row.emailOrLink);
  };

  const handleDelete = (row: UnifiedRow) => {
    if (row.source === "real_estate") deleteRealEstatePartner(row.id);
    if (row.source === "financial") deleteFinancialConsultant(row.id);
    if (row.source === "technical") deleteTechnicalPartner(row.id);
    if (editingId === row.id) resetForm();
  };

  const handleDownloadCsvTemplate = () => {
    const csv = [
      "categoria;nome;empresa;especialidade;whatsapp;email_ou_site",
      "arquitetura;Studio Silva Arquitetura;Silva Arquitetos;Arquiteto;(11) 99999-1111;https://silvaarq.com.br",
      "engenharia;Eng. Carlos Mendes;Mendes Engenharia;Engenheiro Estrutural;(11) 99999-2222;https://mendeseng.com.br",
      "assessoria_capital;Ana Costa;Capital Obra Assessoria;Financiamento Caixa e Home Equity;(11) 99999-3333;ana@capitalobra.com.br",
      "construtor;Construtora Horizonte;Horizonte Alto Padrão;Construtor / Construtora;(11) 99999-4444;https://horizonte.com.br",
      "imobiliario;Roberto Lima;Lima Imóveis;corretor;(11) 99999-5555;roberto@limaimoveis.com.br",
    ].join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "modelo-parceiros-novo-lar.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvUpload = async (file: File | undefined) => {
    if (!file) return;
    const text = await file.text();
    const rows = parseCsvRows(text);
    if (rows.length <= 1) {
      setBulkStatus("A planilha precisa conter cabeçalho e ao menos 1 linha de dados.");
      return;
    }
    let imported = 0;
    for (let i = 1; i < rows.length; i++) {
      const [rawCat, rawName, rawCompany, rawDetail, rawWa, rawEmail] = rows[i];
      if (!rawName || !rawWa) continue;
      persistPartner({
        category: mapCategoryFromCsv(rawCat || ""),
        name: rawName,
        company: rawCompany || "",
        detail: rawDetail || "",
        whatsapp: rawWa,
        emailOrLink: rawEmail || "",
      });
      imported++;
    }
    setBulkStatus(
      imported > 0
        ? `${imported} parceiro(s) importado(s) com sucesso pela planilha.`
        : "Nenhuma linha válida encontrada (preencha ao menos nome e WhatsApp)."
    );
  };

  return (
    <div className="space-y-6">
      {/* 1. Cadastro Unificado + Importação em Massa */}
      <section className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h2 className="text-sm font-bold text-[var(--ink-primary)]">
              {editingId ? "Editar Parceiro" : "Cadastrar Parceiro"}
            </h2>
            <p className="text-[11px] text-[var(--ink-muted)]">
              Escolha a categoria correspondente à etapa da jornada ou importe vários parceiros de
              uma vez via planilha (.csv).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadCsvTemplate}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-white px-3 py-1.5 text-[11px] font-semibold text-[var(--ink-primary)] hover:border-[#182932]"
            >
              <DownloadSimple size={14} aria-hidden="true" />
              Baixar modelo (.csv)
            </button>
            <label className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#182932] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#101d24]">
              <UploadSimple size={14} aria-hidden="true" />
              <span>Importar planilha (.csv)</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => {
                  void handleCsvUpload(e.target.files?.[0]);
                  e.target.value = "";
                }}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        {bulkStatus && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800"
          >
            <CheckCircle size={15} weight="fill" aria-hidden="true" />
            <span>{bulkStatus}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <select
            aria-label="Categoria do parceiro"
            value={category}
            onChange={(e) => {
              const next = e.target.value as UnifiedPartnerCategory;
              setCategory(next);
              if (next === "arquitetura") setSubType("Arquiteto");
              else if (next === "engenharia") setSubType("Engenheiro Estrutural");
              else if (next === "construtor") setSubType("Construtor / Construtora");
              else if (next === "imobiliario") setSubType("corretor");
              else setSubType("Assessoria de Capital para Construção");
            }}
            className="rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2 text-xs font-medium"
          >
            <option value="arquitetura">Escritório de Arquitetura (Etapa 04)</option>
            <option value="engenharia">Engenharia & Projetos (Etapa 04)</option>
            <option value="assessoria_capital">Assessoria de Capital (Etapa 02)</option>
            <option value="construtor">Construtor / Construtora (Etapa 12)</option>
            <option value="imobiliario">Imobiliário / Terrenos (Etapa 03)</option>
          </select>

          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nome do parceiro *"
            className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />

          <input
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Escritório / Empresa"
            className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />

          {category === "imobiliario" ? (
            <select
              value={subType}
              onChange={(e) => setSubType(e.target.value)}
              className="rounded-lg border border-[var(--border-strong)] bg-white px-2.5 py-2 text-xs"
            >
              <option value="corretor">Corretor</option>
              <option value="imobiliaria">Imobiliária</option>
              <option value="loteadora">Loteadora</option>
              <option value="incorporadora">Incorporadora</option>
              <option value="consultor_comercial">Consultor comercial</option>
            </select>
          ) : category === "engenharia" ? (
            <select
              value={subType}
              onChange={(e) => setSubType(e.target.value)}
              className="rounded-lg border border-[var(--border-strong)] bg-white px-2.5 py-2 text-xs"
            >
              <option value="Engenheiro Estrutural">Engenheiro Estrutural</option>
              <option value="Projetista Hidráulico">Projetista Hidráulico</option>
              <option value="Projetista Elétrico">Projetista Elétrico</option>
            </select>
          ) : (
            <input
              value={subType}
              onChange={(e) => setSubType(e.target.value)}
              placeholder="Especialidade / Foco"
              className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
            />
          )}

          <input
            required
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="WhatsApp *"
            className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />

          <div className="flex gap-2">
            <button
              type="submit"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-2 text-xs font-bold text-white hover:bg-[var(--accent-hover)]"
            >
              <Plus size={14} weight="bold" aria-hidden="true" />
              <span>{editingId ? "Salvar" : "Cadastrar"}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-[var(--border-strong)] px-2.5 py-2 text-xs font-semibold text-[var(--ink-secondary)]"
              >
                Cancelar
              </button>
            )}
          </div>

          <input
            value={emailOrLink}
            onChange={(e) => setEmailOrLink(e.target.value)}
            placeholder="E-mail ou URL de portfólio / site (opcional)"
            className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs sm:col-span-2 lg:col-span-6"
          />
        </form>
      </section>

      {/* 2. Listagem Unificada (CRUD completo) */}
      <section className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterCat("all")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filterCat === "all"
                  ? "bg-[#182932] text-white"
                  : "bg-[var(--surface-canvas)] text-[var(--ink-secondary)] hover:text-[#182932]"
              }`}
            >
              Todos ({unifiedRows.length})
            </button>
            {(Object.keys(CATEGORY_META) as UnifiedPartnerCategory[]).map((cat) => {
              const count = unifiedRows.filter((r) => r.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFilterCat(cat)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    filterCat === cat
                      ? "bg-[#182932] text-white"
                      : "bg-[var(--surface-canvas)] text-[var(--ink-secondary)] hover:text-[#182932]"
                  }`}
                >
                  {CATEGORY_META[cat].label} ({count})
                </button>
              );
            })}
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar parceiro..."
            className="w-full rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs sm:w-56"
          />
        </div>

        {filteredRows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-canvas)] p-6 text-center text-xs text-[var(--ink-muted)]">
            Nenhum parceiro cadastrado nesta categoria ainda. Use o formulário acima ou importe uma
            planilha `.csv`.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--ink-muted)]">
                  <th className="py-2.5 pr-3">Parceiro</th>
                  <th className="py-2.5 px-2">Categoria / Etapa</th>
                  <th className="py-2.5 px-2">Especialidade</th>
                  <th className="py-2.5 px-2">WhatsApp</th>
                  <th className="py-2.5 px-2">E-mail / Portfólio</th>
                  <th className="py-2.5 pl-2 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredRows.map((row) => {
                  const meta = CATEGORY_META[row.category];
                  return (
                    <tr key={`${row.source}-${row.id}`} className="hover:bg-[var(--surface-canvas)]">
                      <td className="py-3 pr-3">
                        <p className="font-bold text-[var(--ink-primary)]">{row.name}</p>
                        {row.company && (
                          <p className="text-[11px] text-[var(--ink-muted)]">{row.company}</p>
                        )}
                      </td>
                      <td className="py-3 px-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label} • {meta.stageHint}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-[var(--ink-secondary)]">
                        {row.detail || "—"}
                      </td>
                      <td className="py-3 px-2 font-mono text-[var(--ink-primary)]">
                        {row.whatsapp}
                      </td>
                      <td className="py-3 px-2 text-[var(--ink-muted)]">
                        {row.emailOrLink || "—"}
                      </td>
                      <td className="py-3 pl-2 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleEdit(row)}
                            aria-label={`Editar ${row.name}`}
                            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-white px-2 py-1 text-[11px] font-semibold text-[var(--ink-primary)] hover:border-[#182932]"
                          >
                            <PencilSimple size={13} aria-hidden="true" />
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(row)}
                            aria-label={`Excluir ${row.name}`}
                            className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                          >
                            <Trash size={13} aria-hidden="true" />
                            Excluir
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
