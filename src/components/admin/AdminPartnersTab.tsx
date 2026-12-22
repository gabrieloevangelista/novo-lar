"use client";

import { Select } from "@/components/ui/CustomSelect";
import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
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
  | "assessoria_capital"
  | "imobiliario"
  | "arquitetura"
  | "engenharia"
  | "construtor";

// Ordem cronológica exata da jornada: Etapa 02 até Etapa 12
const CHRONOLOGICAL_CATEGORIES: UnifiedPartnerCategory[] = [
  "assessoria_capital",
  "imobiliario",
  "arquitetura",
  "engenharia",
  "construtor",
];

const CATEGORY_META: Record<
  UnifiedPartnerCategory,
  { label: string; optionLabel: string; stageHint: string; badgeClass: string }
> = {
  assessoria_capital: {
    label: "Assessoria de Capital",
    optionLabel: "Etapa 02 • Assessoria de Capital para Construção",
    stageHint: "Etapa 02",
    badgeClass: "bg-emerald-50 text-emerald-800",
  },
  imobiliario: {
    label: "Imobiliário (Terrenos)",
    optionLabel: "Etapa 03 • Imobiliário (Corretor, Loteadora, Incorporadora)",
    stageHint: "Etapa 03",
    badgeClass: "bg-slate-100 text-slate-700",
  },
  arquitetura: {
    label: "Escritório de Arquitetura",
    optionLabel: "Etapa 04 • Escritório de Arquitetura",
    stageHint: "Etapa 04",
    badgeClass: "bg-[#182932]/10 text-[#182932]",
  },
  engenharia: {
    label: "Engenharia e Projetos",
    optionLabel: "Etapa 04 • Engenharia e Projetos",
    stageHint: "Etapa 04",
    badgeClass: "bg-sky-50 text-sky-800",
  },
  construtor: {
    label: "Construtor / Construtora",
    optionLabel: "Etapa 12 • Construtor / Construtora Parceira",
    stageHint: "Etapa 12",
    badgeClass: "bg-amber-50 text-amber-800",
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
  if (v.includes("capital") || v.includes("financ") || v.includes("credit")) {
    return "assessoria_capital";
  }
  if (v.includes("arquitet")) return "arquitetura";
  if (v.includes("engenh") || v.includes("projet")) return "engenharia";
  if (v.includes("constr")) return "construtor";
  return "imobiliario";
}

function defaultSubTypeForCategory(cat: UnifiedPartnerCategory): string {
  if (cat === "assessoria_capital") return "Assessoria de Capital para Construção";
  if (cat === "imobiliario") return "corretor";
  if (cat === "arquitetura") return "Arquiteto";
  if (cat === "engenharia") return "Engenheiro Estrutural";
  return "Construtor / Construtora";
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

  // Alterna entre a listagem e a tela dedicada de cadastro/edição
  const [viewMode, setViewMode] = useState<"list" | "form">("list");

  // Campos do formulário dedicado
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingSource, setEditingSource] = useState<UnifiedRow["source"] | null>(null);
  const [category, setCategory] = useState<UnifiedPartnerCategory>("assessoria_capital");
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [subType, setSubType] = useState<string>(defaultSubTypeForCategory("assessoria_capital"));
  const [whatsapp, setWhatsapp] = useState("");
  const [emailOrLink, setEmailOrLink] = useState("");

  // Filtros e feedback
  const [filterCat, setFilterCat] = useState<UnifiedPartnerCategory | "all">("all");
  const [search, setSearch] = useState("");
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const unifiedRows = useMemo<UnifiedRow[]>(() => {
    const list: UnifiedRow[] = [];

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
    setCategory("assessoria_capital");
    setSubType(defaultSubTypeForCategory("assessoria_capital"));
    setName("");
    setCompany("");
    setWhatsapp("");
    setEmailOrLink("");
  };

  const openNewPartnerScreen = () => {
    resetForm();
    setFeedbackMsg(null);
    setViewMode("form");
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
    const nowId =
      payload.id || `${payload.category}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;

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

    const isEditing = Boolean(editingId);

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

    const savedName = name.trim();
    resetForm();
    setViewMode("list");
    setFeedbackMsg(
      isEditing
        ? `Parceiro "${savedName}" atualizado com sucesso.`
        : `Parceiro "${savedName}" cadastrado com sucesso.`
    );
  };

  const handleEdit = (row: UnifiedRow) => {
    setEditingId(row.id);
    setEditingSource(row.source);
    setCategory(row.category);
    setName(row.name);
    setCompany(row.company);
    setSubType(row.detail || defaultSubTypeForCategory(row.category));
    setWhatsapp(row.whatsapp);
    setEmailOrLink(row.emailOrLink);
    setFeedbackMsg(null);
    setViewMode("form");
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
      "assessoria_capital;Ana Costa;Capital Obra Assessoria;Financiamento Caixa e Home Equity;(11) 99999-3333;ana@capitalobra.com.br",
      "imobiliario;Roberto Lima;Lima Imóveis;corretor;(11) 99999-5555;roberto@limaimoveis.com.br",
      "arquitetura;Studio Silva Arquitetura;Silva Arquitetos;Arquiteto;(11) 99999-1111;https://silvaarq.com.br",
      "engenharia;Eng. Carlos Mendes;Mendes Engenharia;Engenheiro Estrutural;(11) 99999-2222;https://mendeseng.com.br",
      "construtor;Construtora Horizonte;Horizonte Alto Padrão;Construtor / Construtora;(11) 99999-4444;https://horizonte.com.br",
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
      setFeedbackMsg("A planilha precisa conter cabeçalho e ao menos 1 linha de dados.");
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
    setFeedbackMsg(
      imported > 0
        ? `${imported} parceiro(s) importado(s) com sucesso pela planilha.`
        : "Nenhuma linha válida encontrada (preencha ao menos nome e WhatsApp)."
    );
  };

  // Tela dedicada e estruturada de cadastro / edição de parceiro
  if (viewMode === "form") {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              resetForm();
              setViewMode("list");
            }}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-white px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[#182932]"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Voltar para a lista de parceiros
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-white shadow-sm"
        >
          {/* Cabeçalho da tela */}
          <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-6 py-5 sm:px-8">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
              Rede de Parceiros Novo Lar
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-[var(--ink-primary)]">
              {editingId ? "Editar Parceiro" : "Cadastrar Novo Parceiro"}
            </h2>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Preencha os campos abaixo separadamente para vincular o parceiro à etapa correta da
              jornada do cliente.
            </p>
          </div>

          <div className="divide-y divide-[var(--border-subtle)] px-6 py-6 sm:px-8">
            {/* Bloco 1: Etapa e Especialidade */}
            <div className="space-y-4 pb-6">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--ink-primary)]">
                  1. Posicionamento na Jornada
                </h3>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  Selecione em ordem cronológica qual etapa da jornada este parceiro atende.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="partner-category"
                    className="mb-1.5 block text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    Etapa e Categoria *
                  </label>
                  <Select
                    id="partner-category"
                    value={category}
                    onChange={(e) => {
                      const next = e.target.value as UnifiedPartnerCategory;
                      setCategory(next);
                      setSubType(defaultSubTypeForCategory(next));
                    }}
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--ink-primary)] outline-none transition focus:border-[#182932]"
                  >
                    {CHRONOLOGICAL_CATEGORIES.map((catKey) => (
                      <option key={catKey} value={catKey}>
                        {CATEGORY_META[catKey].optionLabel}
                      </option>
                    ))}
                  </Select>
                </div>

                <div>
                  <label
                    htmlFor="partner-subtype"
                    className="mb-1.5 block text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    Especialidade / Perfil *
                  </label>
                  {category === "imobiliario" ? (
                    <Select
                      id="partner-subtype"
                      value={subType}
                      onChange={(e) => setSubType(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--ink-primary)] outline-none transition focus:border-[#182932]"
                    >
                      <option value="corretor">Corretor</option>
                      <option value="imobiliaria">Imobiliária</option>
                      <option value="loteadora">Loteadora</option>
                      <option value="incorporadora">Incorporadora</option>
                      <option value="consultor_comercial">Consultor comercial</option>
                    </Select>
                  ) : category === "engenharia" ? (
                    <Select
                      id="partner-subtype"
                      value={subType}
                      onChange={(e) => setSubType(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--ink-primary)] outline-none transition focus:border-[#182932]"
                    >
                      <option value="Engenheiro Estrutural">Engenheiro Estrutural</option>
                      <option value="Projetista Hidráulico">Projetista Hidráulico</option>
                      <option value="Projetista Elétrico">Projetista Elétrico</option>
                    </Select>
                  ) : (
                    <input
                      id="partner-subtype"
                      type="text"
                      value={subType}
                      onChange={(e) => setSubType(e.target.value)}
                      placeholder="Ex: Financiamento Caixa, Arquiteto, Obra Alto Padrão"
                      className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--ink-primary)] outline-none transition focus:border-[#182932]"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Bloco 2: Identificação */}
            <div className="space-y-4 py-6">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--ink-primary)]">
                  2. Dados de Identificação
                </h3>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  Informe o nome principal e o escritório ou empresa vinculada.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="partner-name"
                    className="mb-1.5 block text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    Nome do Parceiro ou Responsável *
                  </label>
                  <input
                    id="partner-name"
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Studio Silva Arquitetura"
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--ink-primary)] outline-none transition focus:border-[#182932]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="partner-company"
                    className="mb-1.5 block text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    Escritório / Empresa (opcional)
                  </label>
                  <input
                    id="partner-company"
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Ex: Silva Arquitetos Associados"
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--ink-primary)] outline-none transition focus:border-[#182932]"
                  />
                </div>
              </div>
            </div>

            {/* Bloco 3: Contato */}
            <div className="space-y-4 pt-6">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--ink-primary)]">
                  3. Canais de Contato
                </h3>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  Canais usados pela equipe Novo Lar e pelos clientes durante a jornada.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="partner-whatsapp"
                    className="mb-1.5 block text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    WhatsApp Comercial *
                  </label>
                  <input
                    id="partner-whatsapp"
                    required
                    type="tel"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--ink-primary)] outline-none transition focus:border-[#182932]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="partner-link"
                    className="mb-1.5 block text-xs font-semibold text-[var(--ink-primary)]"
                  >
                    E-mail, Site ou Portfólio (opcional)
                  </label>
                  <input
                    id="partner-link"
                    type="text"
                    value={emailOrLink}
                    onChange={(e) => setEmailOrLink(e.target.value)}
                    placeholder="contato@empresa.com.br ou https://..."
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--ink-primary)] outline-none transition focus:border-[#182932]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Rodapé com botão de envio destacado */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-6 py-4 sm:px-8">
            <button
              type="button"
              onClick={() => {
                resetForm();
                setViewMode("list");
              }}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[var(--border-strong)] bg-white px-5 py-2.5 text-xs font-semibold text-[var(--ink-secondary)] transition hover:border-[#182932] hover:text-[var(--ink-primary)]"
            >
              Cancelar
            </button>

            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#182932] px-7 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#101d24]"
            >
              <CheckCircle size={18} weight="bold" aria-hidden="true" />
              <span>{editingId ? "Salvar Alterações" : "Cadastrar Parceiro"}</span>
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Barra superior de ações */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-white p-4">
        <div>
          <h2 className="text-sm font-bold text-[var(--ink-primary)]">
            Parceiros Cadastrados ({unifiedRows.length})
          </h2>
          <p className="text-xs text-[var(--ink-muted)]">
            Gerencie parceiros por etapa da jornada ou importe em massa via planilha.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={openNewPartnerScreen}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#182932] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#101d24]"
          >
            <Plus size={15} weight="bold" aria-hidden="true" />
            <span>Novo Parceiro</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadCsvTemplate}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[#182932]"
          >
            <DownloadSimple size={15} aria-hidden="true" />
            <span>Modelo (.csv)</span>
          </button>

          <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[#182932]">
            <UploadSimple size={15} aria-hidden="true" />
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

      {feedbackMsg && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800"
        >
          <CheckCircle size={16} weight="fill" aria-hidden="true" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Listagem Unificada */}
      <section className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-white p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1 overflow-x-auto pb-1.5 scroll-smooth">
            <div className="flex w-max flex-nowrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFilterCat("all")}
                className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  filterCat === "all"
                    ? "bg-[#182932] text-white"
                    : "bg-[var(--surface-canvas)] text-[var(--ink-secondary)] hover:text-[#182932]"
                }`}
              >
                Todos ({unifiedRows.length})
              </button>
              {CHRONOLOGICAL_CATEGORIES.map((cat) => {
                const count = unifiedRows.filter((r) => r.category === cat).length;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setFilterCat(cat)}
                    className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      filterCat === cat
                        ? "bg-[#182932] text-white"
                        : "bg-[var(--surface-canvas)] text-[var(--ink-secondary)] hover:text-[#182932]"
                    }`}
                  >
                    {CATEGORY_META[cat].stageHint} • {CATEGORY_META[cat].label} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar parceiro..."
            className="w-full shrink-0 rounded-lg border border-[var(--border-strong)] px-3 py-1.5 text-xs lg:w-56"
          />
        </div>

        {filteredRows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-canvas)] p-8 text-center">
            <p className="text-xs text-[var(--ink-muted)]">
              Nenhum parceiro cadastrado nesta categoria ainda.
            </p>
            <button
              type="button"
              onClick={openNewPartnerScreen}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-[#182932] px-4 py-2 text-xs font-semibold text-white hover:bg-[#101d24]"
            >
              <Plus size={14} weight="bold" aria-hidden="true" />
              <span>Cadastrar primeiro parceiro</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--ink-muted)]">
                  <th className="py-2.5 pr-3">Parceiro</th>
                  <th className="py-2.5 px-2">Etapa e Categoria</th>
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
                          {meta.stageHint} • {meta.label}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-[var(--ink-secondary)]">
                        {row.detail || "Não informado"}
                      </td>
                      <td className="py-3 px-2 font-mono text-[var(--ink-primary)]">
                        {row.whatsapp}
                      </td>
                      <td className="py-3 px-2 text-[var(--ink-muted)]">
                        {row.emailOrLink || "Não informado"}
                      </td>
                      <td className="py-3 pl-2 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleEdit(row)}
                            aria-label={`Editar ${row.name}`}
                            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-white px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-primary)] hover:border-[#182932]"
                          >
                            <PencilSimple size={13} aria-hidden="true" />
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(row)}
                            aria-label={`Excluir ${row.name}`}
                            className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50"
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
