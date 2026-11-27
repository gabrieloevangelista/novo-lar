"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowSquareOut,
  Buildings,
  CaretLeft,
  CaretRight,
  ChartBar,
  Database,
  Handshake,
  List,
  LockSimple,
  SignOut,
  Users,
  UsersThree,
  X,
} from "@phosphor-icons/react";
import { AppHeader } from "@/components/AppHeader";
import { usePlatform } from "@/context/PlatformContext";
import { AdminDashboardTab } from "@/components/admin/AdminDashboardTab";
import { AdminLeadsTab } from "@/components/admin/AdminLeadsTab";
import { AdminRealEstateTab } from "@/components/admin/AdminRealEstateTab";
import { AdminPartnersTab } from "@/components/admin/AdminPartnersTab";
import { AdminInterestsTab } from "@/components/admin/AdminInterestsTab";

type AdminTab = "dashboard" | "leads" | "imobiliario" | "interesses" | "parceiros";

const SIDEBAR_STORAGE_KEY = "novo-lar:admin-sidebar-collapsed";

export default function AdminPage() {
  const {
    adminSession,
    databaseMode,
    journeys,
    developments,
    purchaseInterests,
    loginAdmin,
    logoutAdmin,
  } = usePlatform();

  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [email, setEmail] = useState(
    process.env.NEXT_PUBLIC_ADMIN_DEFAULT_EMAIL || "admin@lardossonhos.com.br"
  );
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
      if (saved === "true") setSidebarCollapsed(true);
    } catch {
      // ignore
    }
  }, []);

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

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
          <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-white shadow-sm">
            <div className="bg-[#182932] px-7 py-6 text-white">
              <div className="flex items-center gap-2 text-[#5cd5d9]">
                <LockSimple size={18} weight="bold" aria-hidden="true" />
                <span className="font-mono text-[11px] font-semibold uppercase tracking-wider">
                  Acesso Restrito
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-bold tracking-tight">
                Painel Administrativo
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Área autenticada independente da jornada do cliente para gestão comercial, técnica
                e imobiliária.
              </p>
            </div>

            <div className="p-7">
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="admin-email" className="mb-1.5 block text-xs font-semibold text-[var(--ink-primary)]">
                    E-mail administrativo
                  </label>
                  <input
                    id="admin-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--ink-primary)] outline-none transition focus:border-[#182932] focus:ring-2 focus:ring-[#182932]/10"
                  />
                </div>
                <div>
                  <label htmlFor="admin-pass" className="mb-1.5 block text-xs font-semibold text-[var(--ink-primary)]">
                    Senha (mínimo 6 caracteres)
                  </label>
                  <input
                    id="admin-pass"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--ink-primary)] outline-none transition focus:border-[#182932] focus:ring-2 focus:ring-[#182932]/10"
                  />
                </div>
                {loginError && (
                  <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    {loginError}
                  </p>
                )}
                <button
                  type="submit"
                  className="min-h-[46px] w-full rounded-xl bg-[#182932] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#223945]"
                >
                  Entrar no Painel
                </button>
              </form>

              <div className="mt-5 flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-3.5 py-2.5 text-[11px] text-[var(--ink-secondary)]">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    databaseMode ? "bg-emerald-500" : "bg-amber-500"
                  }`}
                />
                <span>
                  {databaseMode
                    ? "Conectado ao Neon PostgreSQL"
                    : "Modo local (configure DATABASE_URL com a string do Neon)"}
                </span>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const navGroups: Array<{
    groupLabel: string;
    items: Array<{
      id: AdminTab;
      label: string;
      subtitle: string;
      icon: React.ElementType;
      badge?: number;
    }>;
  }> = [
    {
      groupLabel: "Visão Geral",
      items: [
        {
          id: "dashboard",
          label: "Dashboard Comercial",
          subtitle: "Indicadores consolidados de jornadas, financiamento e interesses",
          icon: ChartBar,
        },
      ],
    },
    {
      groupLabel: "Operação Comercial",
      items: [
        {
          id: "leads",
          label: "Gestão de Leads",
          subtitle: "Dossiês de clientes, avaliação técnica, propostas e contratação",
          icon: Users,
          badge: journeys.length,
        },
        {
          id: "interesses",
          label: "Interesses Imobiliários",
          subtitle: "Funil de contatos e visitas gerados pelo catálogo de loteamentos",
          icon: Handshake,
          badge: purchaseInterests.length,
        },
      ],
    },
    {
      groupLabel: "Catálogo & Rede",
      items: [
        {
          id: "imobiliario",
          label: "Terrenos e Empreendimentos",
          subtitle: "Regiões, loteamentos, padrões, avaliações e tabela de lotes",
          icon: Buildings,
          badge: developments.length,
        },
        {
          id: "parceiros",
          label: "Parceiros e Consultores",
          subtitle: "Corretores, consultores financeiros e equipe técnica parceira",
          icon: UsersThree,
        },
      ],
    },
  ];

  const allItems = navGroups.flatMap((g) => g.items);
  const currentMeta = allItems.find((i) => i.id === activeTab) || allItems[0];
  const userInitials = (adminSession.name || adminSession.email)
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  const handleSelectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="flex min-h-[100dvh] bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      {/* Overlay mobile */}
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Fechar menu lateral"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[1px] lg:hidden"
        />
      )}

      {/* Sidebar retrátil (Desktop + Drawer Mobile) */}
      <aside
        aria-label="Navegação administrativa"
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-white/10 bg-[#182932] text-white transition-all duration-200 ease-out lg:sticky lg:top-0 lg:h-[100dvh] ${
          sidebarCollapsed ? "lg:w-[78px]" : "lg:w-[272px]"
        } ${
          mobileMenuOpen
            ? "w-[272px] translate-x-0"
            : "w-[272px] -translate-x-full lg:translate-x-0"
        }`}
      >
        {/* Topo da Sidebar */}
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#5cd5d9]/15 font-mono text-xs font-bold text-[#5cd5d9] ring-1 ring-[#5cd5d9]/30">
              NL
            </div>
            {(!sidebarCollapsed || mobileMenuOpen) && (
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-tight text-white">
                  Novo Lar
                </p>
                <p className="truncate font-mono text-[10px] uppercase tracking-wider text-[#5cd5d9]">
                  Painel Admin
                </p>
              </div>
            )}
          </div>

          {/* Botão fechar no mobile */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Fechar menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X size={18} />
          </button>

          {/* Botão Expand / Collapse no desktop */}
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? "Expandir menu lateral" : "Recolher menu lateral"}
            title={sidebarCollapsed ? "Expandir menu" : "Recolher menu"}
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-slate-300 transition hover:border-[#5cd5d9]/40 hover:bg-white/10 hover:text-[#5cd5d9] lg:flex"
          >
            {sidebarCollapsed ? <CaretRight size={15} weight="bold" /> : <CaretLeft size={15} weight="bold" />}
          </button>
        </div>

        {/* Links de Navegação */}
        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
          {navGroups.map((group) => (
            <div key={group.groupLabel}>
              {(!sidebarCollapsed || mobileMenuOpen) ? (
                <p className="mb-2 px-2.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                  {group.groupLabel}
                </p>
              ) : (
                <div className="mx-auto mb-2 h-px w-6 bg-white/10" aria-hidden="true" />
              )}

              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  const showLabel = !sidebarCollapsed || mobileMenuOpen;

                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectTab(item.id)}
                        title={!showLabel ? item.label : undefined}
                        aria-current={active ? "page" : undefined}
                        className={`group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-all ${
                          showLabel ? "justify-between" : "justify-center"
                        } ${
                          active
                            ? "bg-[#5cd5d9]/15 text-white shadow-sm ring-1 ring-[#5cd5d9]/30"
                            : "text-slate-300 hover:bg-white/6 hover:text-white"
                        }`}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#5cd5d9]"
                          />
                        )}

                        <span className="flex min-w-0 items-center gap-3">
                          <Icon
                            size={19}
                            weight={active ? "fill" : "regular"}
                            className={`shrink-0 transition-colors ${
                              active ? "text-[#5cd5d9]" : "text-slate-400 group-hover:text-white"
                            }`}
                            aria-hidden="true"
                          />
                          {showLabel && <span className="truncate">{item.label}</span>}
                        </span>

                        {showLabel && typeof item.badge === "number" && (
                          <span
                            className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                              active
                                ? "bg-[#5cd5d9] text-[#182932]"
                                : "bg-white/10 text-slate-300"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Rodapé da Sidebar */}
        <div className="space-y-2.5 border-t border-white/10 p-3">
          {/* Status do Banco */}
          <div
            title={databaseMode ? "Neon PostgreSQL conectado" : "Persistência Local"}
            className={`flex items-center gap-2.5 rounded-xl bg-white/5 px-3 py-2 text-[11px] ${
              sidebarCollapsed && !mobileMenuOpen ? "justify-center px-2" : ""
            }`}
          >
            <Database
              size={15}
              weight="duotone"
              className={databaseMode ? "shrink-0 text-[#5cd5d9]" : "shrink-0 text-amber-400"}
              aria-hidden="true"
            />
            {(!sidebarCollapsed || mobileMenuOpen) && (
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-white">
                  {databaseMode ? "Neon PostgreSQL" : "Persistência Local"}
                </p>
                <p className="truncate text-[10px] text-slate-400">
                  {databaseMode ? "Sincronizado na nuvem" : "Aguardando DATABASE_URL"}
                </p>
              </div>
            )}
          </div>

          {/* Link para o site público */}
          <Link
            href="/"
            target="_blank"
            title="Abrir site público"
            className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white ${
              sidebarCollapsed && !mobileMenuOpen ? "justify-center px-2" : ""
            }`}
          >
            <ArrowSquareOut size={17} aria-hidden="true" className="shrink-0 text-slate-400" />
            {(!sidebarCollapsed || mobileMenuOpen) && <span>Ver site público</span>}
          </Link>

          {/* Perfil + Sair */}
          <div
            className={`flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#13222a] p-2.5 ${
              sidebarCollapsed && !mobileMenuOpen ? "flex-col justify-center gap-2 p-2" : ""
            }`}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#5cd5d9]/20 font-mono text-xs font-bold text-[#5cd5d9]">
              {userInitials || "AD"}
            </div>
            {(!sidebarCollapsed || mobileMenuOpen) && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold capitalize text-white">
                  {adminSession.name || "Administrador"}
                </p>
                <p className="truncate text-[10px] text-slate-400">{adminSession.email}</p>
              </div>
            )}
            <button
              type="button"
              onClick={logoutAdmin}
              title="Sair do painel"
              aria-label="Sair do painel"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-300 transition hover:bg-red-500/20 hover:text-red-300"
            >
              <SignOut size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Área Principal */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar limpa e fixa */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu lateral"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-white text-[var(--ink-primary)] hover:bg-[var(--surface-canvas)] lg:hidden"
            >
              <List size={18} weight="bold" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-bold tracking-tight text-[var(--ink-primary)] sm:text-lg">
                  {currentMeta.label}
                </h1>
              </div>
              <p className="hidden truncate text-xs text-[var(--ink-secondary)] sm:block">
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <span
              className={`hidden items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold sm:inline-flex ${
                databaseMode
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  databaseMode ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              {databaseMode ? "Neon PostgreSQL" : "Persistência Local"}
            </span>

            <button
              type="button"
              onClick={logoutAdmin}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] transition hover:bg-[var(--surface-canvas)]"
            >
              <SignOut size={14} aria-hidden="true" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </header>

        {/* Conteúdo do Módulo */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {activeTab === "dashboard" && <AdminDashboardTab />}
          {activeTab === "leads" && <AdminLeadsTab />}
          {activeTab === "imobiliario" && <AdminRealEstateTab />}
          {activeTab === "interesses" && <AdminInterestsTab />}
          {activeTab === "parceiros" && <AdminPartnersTab />}
        </main>
      </div>
    </div>
  );
}
