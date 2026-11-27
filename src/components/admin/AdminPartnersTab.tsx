"use client";

import React, { useState } from "react";
import { Trash } from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import type { RealEstatePartner, TechnicalPartner } from "@/types/platform";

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

  // Parceiro Imobiliário
  const [reName, setReName] = useState("");
  const [reCompany, setReCompany] = useState("");
  const [reType, setReType] = useState<RealEstatePartner["partnerType"]>("corretor");
  const [reWhatsapp, setReWhatsapp] = useState("");
  const [reEmail, setReEmail] = useState("");

  // Consultor Financeiro
  const [fcName, setFcName] = useState("");
  const [fcCompany, setFcCompany] = useState("");
  const [fcSpecialty, setFcSpecialty] = useState("");
  const [fcWhatsapp, setFcWhatsapp] = useState("");

  // Parceiro Técnico
  const [tpName, setTpName] = useState("");
  const [tpSpecialty, setTpSpecialty] = useState<TechnicalPartner["specialty"]>("Arquiteto");
  const [tpWhatsapp, setTpWhatsapp] = useState("");
  const [tpPortfolio, setTpPortfolio] = useState("");

  return (
    <div className="space-y-8">
      {/* 1. Parceiros Imobiliários */}
      <section className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-white p-5">
        <h2 className="text-sm font-bold text-[var(--ink-primary)]">
          Parceiros Imobiliários (Corretores, Imobiliárias, Loteadoras e Incorporadoras)
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!reName.trim() || !reWhatsapp.trim()) return;
            upsertRealEstatePartner({
              id: `rep-${Date.now()}`,
              name: reName.trim(),
              company: reCompany.trim(),
              partnerType: reType,
              phone: reWhatsapp.trim(),
              whatsapp: reWhatsapp.trim(),
              email: reEmail.trim(),
              linkedDevelopmentIds: [],
              servedRegions: [],
              active: true,
            });
            setReName("");
            setReCompany("");
            setReWhatsapp("");
            setReEmail("");
          }}
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-6"
        >
          <input
            required
            value={reName}
            onChange={(e) => setReName(e.target.value)}
            placeholder="Nome *"
            className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />
          <input
            value={reCompany}
            onChange={(e) => setReCompany(e.target.value)}
            placeholder="Empresa"
            className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />
          <select
            value={reType}
            onChange={(e) => setReType(e.target.value as RealEstatePartner["partnerType"])}
            className="rounded-lg border border-[var(--border-strong)] bg-white px-2.5 py-2 text-xs"
          >
            <option value="corretor">Corretor</option>
            <option value="imobiliaria">Imobiliária</option>
            <option value="loteadora">Loteadora</option>
            <option value="incorporadora">Incorporadora</option>
            <option value="consultor_comercial">Consultor comercial</option>
          </select>
          <input
            required
            value={reWhatsapp}
            onChange={(e) => setReWhatsapp(e.target.value)}
            placeholder="WhatsApp *"
            className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />
          <input
            type="email"
            value={reEmail}
            onChange={(e) => setReEmail(e.target.value)}
            placeholder="E-mail"
            className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="rounded-lg bg-[var(--accent-primary)] px-3 py-2 text-xs font-bold text-white"
          >
            + Cadastrar
          </button>
        </form>

        {realEstatePartners.length > 0 && (
          <ul className="divide-y divide-[var(--border-subtle)] text-xs">
            {realEstatePartners.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-2">
                <span>
                  <strong>{p.name}</strong> ({p.partnerType}) • {p.company} • {p.whatsapp}
                </span>
                <button
                  type="button"
                  onClick={() => deleteRealEstatePartner(p.id)}
                  className="text-[var(--ink-muted)] hover:text-red-700"
                >
                  <Trash size={14} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 2. Consultores Financeiros */}
      <section className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-white p-5">
        <h2 className="text-sm font-bold text-[var(--ink-primary)]">
          Consultores Financeiros Parceiros (Vitrine Etapa 02, até 4 ativos)
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!fcName.trim() || !fcWhatsapp.trim()) return;
            upsertFinancialConsultant({
              id: `fc-${Date.now()}`,
              name: fcName.trim(),
              company: fcCompany.trim(),
              specialty: fcSpecialty.trim() || "Estruturação de Crédito Imobiliário",
              bio: "",
              whatsapp: fcWhatsapp.trim(),
              active: true,
            });
            setFcName("");
            setFcCompany("");
            setFcSpecialty("");
            setFcWhatsapp("");
          }}
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-5"
        >
          <input
            required
            value={fcName}
            onChange={(e) => setFcName(e.target.value)}
            placeholder="Nome do consultor *"
            className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />
          <input
            value={fcCompany}
            onChange={(e) => setFcCompany(e.target.value)}
            placeholder="Empresa / Escritório"
            className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />
          <input
            value={fcSpecialty}
            onChange={(e) => setFcSpecialty(e.target.value)}
            placeholder="Especialidade (Caixa, Consórcio...)"
            className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />
          <input
            required
            value={fcWhatsapp}
            onChange={(e) => setFcWhatsapp(e.target.value)}
            placeholder="WhatsApp *"
            className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="rounded-lg bg-[var(--accent-primary)] px-3 py-2 text-xs font-bold text-white"
          >
            + Cadastrar
          </button>
        </form>

        {financialConsultants.length > 0 && (
          <ul className="divide-y divide-[var(--border-subtle)] text-xs">
            {financialConsultants.map((c) => (
              <li key={c.id} className="flex items-center justify-between py-2">
                <span>
                  <strong>{c.name}</strong> • {c.specialty} • {c.whatsapp}
                </span>
                <button
                  type="button"
                  onClick={() => deleteFinancialConsultant(c.id)}
                  className="text-[var(--ink-muted)] hover:text-red-700"
                >
                  <Trash size={14} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* 3. Parceiros Técnicos */}
      <section className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-white p-5">
        <h2 className="text-sm font-bold text-[var(--ink-primary)]">
          Parceiros Técnicos (Vitrine Etapa 04, Projetos)
        </h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!tpName.trim() || !tpWhatsapp.trim()) return;
            upsertTechnicalPartner({
              id: `tp-${Date.now()}`,
              name: tpName.trim(),
              specialty: tpSpecialty,
              presentation: "",
              portfolioUrl: tpPortfolio.trim() || undefined,
              whatsapp: tpWhatsapp.trim(),
              active: true,
            });
            setTpName("");
            setTpWhatsapp("");
            setTpPortfolio("");
          }}
          className="grid grid-cols-1 gap-2.5 sm:grid-cols-5"
        >
          <input
            required
            value={tpName}
            onChange={(e) => setTpName(e.target.value)}
            placeholder="Nome / Escritório *"
            className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />
          <select
            value={tpSpecialty}
            onChange={(e) => setTpSpecialty(e.target.value as TechnicalPartner["specialty"])}
            className="rounded-lg border border-[var(--border-strong)] bg-white px-2.5 py-2 text-xs"
          >
            <option value="Arquiteto">Arquiteto</option>
            <option value="Engenheiro Estrutural">Engenheiro Estrutural</option>
            <option value="Projetista Hidráulico">Projetista Hidráulico</option>
            <option value="Projetista Elétrico">Projetista Elétrico</option>
            <option value="Designer de Interiores">Designer de Interiores</option>
          </select>
          <input
            required
            value={tpWhatsapp}
            onChange={(e) => setTpWhatsapp(e.target.value)}
            placeholder="WhatsApp *"
            className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />
          <input
            type="url"
            value={tpPortfolio}
            onChange={(e) => setTpPortfolio(e.target.value)}
            placeholder="URL Portfólio (opcional)"
            className="rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs"
          />
          <button
            type="submit"
            className="rounded-lg bg-[var(--accent-primary)] px-3 py-2 text-xs font-bold text-white"
          >
            + Cadastrar
          </button>
        </form>

        {technicalPartners.length > 0 && (
          <ul className="divide-y divide-[var(--border-subtle)] text-xs">
            {technicalPartners.map((p) => (
              <li key={p.id} className="flex items-center justify-between py-2">
                <span>
                  <strong>{p.name}</strong> • {p.specialty} • {p.whatsapp}
                </span>
                <button
                  type="button"
                  onClick={() => deleteTechnicalPartner(p.id)}
                  className="text-[var(--ink-muted)] hover:text-red-700"
                >
                  <Trash size={14} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
