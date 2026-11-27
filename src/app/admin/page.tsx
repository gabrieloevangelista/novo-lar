"use client";

import React, { useState } from "react";
import {
  Buildings,
  ChartBar,
  Handshake,
  LockSimple,
  SignOut,
  Users,
  UsersThree,
} from "@phosphor-icons/react";
import { AppHeader } from "@/components/AppHeader";
import { usePlatform } from "@/context/PlatformContext";
import { AdminDashboardTab } from "@/components/admin/AdminDashboardTab";
import { AdminLeadsTab } from "@/components/admin/AdminLeadsTab";
import { AdminRealEstateTab } from "@/components/admin/AdminRealEstateTab";
import { AdminPartnersTab } from "@/components/admin/AdminPartnersTab";
import { AdminInterestsTab } from "@/components/admin/AdminInterestsTab";

type AdminTab = "dashboard" | "leads" | "imobiliario" | "interesses" | "parceiros";

export default function AdminPage() {
  const { adminSession, supabaseMode, loginAdmin, logoutAdmin } = usePlatform();
  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [email, setEmail] = useState(
    process.env.NEXT_PUBLIC_ADMIN_DEFAULT_EMAIL || "admin@lardossonhos.com.br"
  );
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const res = loginAdmin(email, password);
    if (!res.ok) {
      setLoginError(res.error || "Falha na autenticação.");
      return;
    }
    setLoginError(null);
  };

  if (!adminSession) {
    return (
      <div className="min-h-[100dvh] bg-[var(--surface-canvas)]">
        <AppHeader />
        <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-16">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-7 shadow-sm">
            <div className="flex items-center gap-2.5 text-[var(--accent-primary)]">
              <LockSimple size={22} weight="bold" aria-hidden="true" />
              <span className="font-mono text-xs font-semibold uppercase">
                Acesso Restrito
              </span>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-[var(--ink-primary)]">
              Painel Administrativo
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Área autenticada independente da jornada do cliente para gestão comercial, técnica e
              imobiliária.
            </p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-email" className="mb-1 block text-xs font-semibold">
                  E-mail administrativo
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-strong)] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="admin-pass" className="mb-1 block text-xs font-semibold">
                  Senha (mínimo 6 caracteres)
                </label>
                <input
                  id="admin-pass"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[var(--border-strong)] px-3.5 py-2.5 text-sm"
                />
              </div>
              {loginError && (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {loginError}
                </p>
              )}
              <button
                type="submit"
                className="min-h-[46px] w-full rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--accent-hover)]"
              >
                Entrar no Painel
              </button>
            </form>

            <p className="mt-4 text-[11px] text-[var(--ink-muted)]">
              Modo atual:{" "}
              {supabaseMode
                ? "Conectado ao Supabase Auth / PostgreSQL"
                : "Ambiente local (configure .env.local com chaves Supabase para produção)"}
            </p>
          </div>
        </main>
      </div>
    );
  }

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ElementType }> = [
    { id: "dashboard", label: "Dashboard Comercial", icon: ChartBar },
    { id: "leads", label: "Gestão de Leads", icon: Users },
    { id: "imobiliario", label: "Terrenos e Empreendimentos", icon: Buildings },
    { id: "interesses", label: "Interesses Imobiliários", icon: Handshake },
    { id: "parceiros", label: "Parceiros e Consultores", icon: UsersThree },
  ];

  return (
    <div className="min-h-[100dvh] bg-[var(--surface-canvas)]">
      <AppHeader />

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]">
              Painel Administrativo
            </h1>
            <p className="text-xs text-[var(--ink-secondary)]">
              Conectado como <strong>{adminSession.email}</strong> •{" "}
              {supabaseMode ? "Supabase Produção" : "Persistência Local"}
            </p>
          </div>

          <button
            type="button"
            onClick={logoutAdmin}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
          >
            <SignOut size={15} aria-hidden="true" />
            Sair
          </button>
        </div>

        {/* Navegação de Abas */}
        <div role="tablist" aria-label="Módulos administrativos" className="mb-6 flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                    : "border-[var(--border-subtle)] bg-white text-[var(--ink-secondary)] hover:border-[var(--accent-primary)]"
                }`}
              >
                <Icon size={16} weight={active ? "fill" : "regular"} aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div>
          {activeTab === "dashboard" && <AdminDashboardTab />}
          {activeTab === "leads" && <AdminLeadsTab />}
          {activeTab === "imobiliario" && <AdminRealEstateTab />}
          {activeTab === "interesses" && <AdminInterestsTab />}
          {activeTab === "parceiros" && <AdminPartnersTab />}
        </div>
      </main>
    </div>
  );
}
