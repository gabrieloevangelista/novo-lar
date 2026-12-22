"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowSquareOut,
  Buildings,
  CalendarBlank,
  CaretLeft,
  CaretRight,
  ChartBar,
  Database,
  Eye,
  EyeSlash,
  Handshake,
  List,
  LockSimple,
  ShieldCheck,
  SignOut,
  Users,
  UsersThree,
  X,
} from "@phosphor-icons/react";
import { BrandLogo, BrandMark } from "@/components/BrandLogo";
import { usePlatform } from "@/context/PlatformContext";
import { AdminAgendaTab } from "@/components/admin/AdminAgendaTab";
import { AdminDashboardTab } from "@/components/admin/AdminDashboardTab";
import { AdminLeadsTab } from "@/components/admin/AdminLeadsTab";
import { AdminRealEstateTab } from "@/components/admin/AdminRealEstateTab";
import { AdminPartnersTab } from "@/components/admin/AdminPartnersTab";
import { AdminPrivacyTab } from "@/components/admin/AdminPrivacyTab";
import { AdminInterestsTab } from "@/components/admin/AdminInterestsTab";
import { groupInterestsByClient } from "@/lib/leads";

type AdminTab = "dashboard" | "leads" | "agenda" | "imobiliario" | "interesses" | "parceiros" | "privacidade";

const SIDEBAR_STORAGE_KEY = "novo-lar:admin-sidebar-collapsed";

export function AdminPanelView() {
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
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [needsSetup, setNeedsSetup] = useState(false);

  useEffect(() => {
    fetch("/api/admin/session", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { needsSetup?: boolean }) => setNeedsSetup(Boolean(data.needsSetup)))
      .catch(() => undefined);
  }, []);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await loginAdmin(email, password, needsSetup ? code : undefined);
    if (!res.ok) {
      setLoginError(res.error || "Falha na autenticação.");
      return;
    }
    setLoginError(null);
    setNeedsSetup(false);
  };

  // Tela de Login Split-Screen (dividida: foto arquitetônica + logo à esquerda, formulário limpo à direita)
  if (!adminSession) {
    return (
      <div className="grid min-h-[100dvh] grid-cols-1 bg-white lg:grid-cols-12">
        {/* Lado esquerdo: Fotografia arquitetônica + identidade */}
        <div className="relative hidden overflow-hidden bg-[#182932] lg:col-span-7 lg:flex lg:flex-col lg:justify-between lg:p-12">
          <img
            src="/images/hero-casa-campo.jpg"
            alt="Residência contemporânea no campo"
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#182932] via-[#182932]/55 to-[#182932]/75"
          />

          <div className="relative z-10 flex items-center justify-between">
            <Link href="/" className="inline-flex items-center">
              <BrandLogo size={38} animated tone="light" />
            </Link>
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#5cd5d9] backdrop-blur-xs">
              Gestão Interna
            </span>
          </div>

          <div className="relative z-10 max-w-lg space-y-4">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#5cd5d9]">
              A Jornada para o seu novo lar no campo
            </p>
            <h2 className="text-3xl font-semibold leading-tight text-white xl:text-4xl">
              Controle completo de leads, loteamentos e viabilidade em um só lugar.
            </h2>
            <p className="text-sm leading-relaxed text-white/75">
              Acompanhe cada etapa da jornada, organize interesses agrupados por cliente e publique
              propostas comerciais com transparência.
            </p>
          </div>
        </div>

        {/* Lado direito: Formulário de login */}
        <div className="flex flex-col justify-between px-6 py-10 sm:px-12 lg:col-span-5 lg:px-14 lg:py-12">
          <div className="flex items-center justify-between lg:hidden">
            <Link href="/" className="inline-flex items-center">
              <BrandLogo size={30} animated tone="dark" />
            </Link>
            <Link
              href="/"
              className="text-xs font-medium text-[var(--ink-muted)] hover:text-[#182932]"
            >
              Voltar ao site
            </Link>
          </div>

          <div className="mx-auto my-auto w-full max-w-sm py-8">
            <div className="mb-8 hidden lg:block">
              <BrandLogo size={28} tone="dark" />
            </div>

            <div className="inline-flex items-center gap-2 rounded-full bg-[#e6f7f8] px-3 py-1 text-[#182932]">
              <LockSimple size={14} weight="bold" aria-hidden="true" />
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest">
                Acesso Restrito
              </span>
            </div>

            <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[var(--ink-primary)]">
              Painel Administrativo
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[var(--ink-muted)]">
              Entre com suas credenciais administrativas para acessar o dossiê de leads, o catálogo
              de loteamentos e os interesses imobiliários.
            </p>

            <form onSubmit={handleLogin} className="mt-8 space-y-5">
              {needsSetup && (
                <div>
                  <p className="mb-3 rounded-lg bg-[#e6f7f8] px-3.5 py-2.5 text-xs text-[var(--ink-primary)]">
                    Primeiro acesso: digite o código que você recebeu e escolha seu e-mail e senha
                    (10 caracteres ou mais). Salve no navegador quando ele perguntar.
                  </p>
                  <label htmlFor="admin-code" className="mb-1.5 block text-xs font-semibold text-[var(--ink-primary)]">
                    Código de primeiro acesso
                  </label>
                  <input
                    id="admin-code"
                    type="text"
                    required
                    autoComplete="off"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-white px-4 py-3 font-mono text-sm uppercase"
                  />
                </div>
              )}
              <div>
                <label
                  htmlFor="admin-email"
                  className="mb-1.5 block text-xs font-semibold text-[var(--ink-primary)]"
                >
                  E-mail administrativo
                </label>
                <input
                  id="admin-email"
                  type="email"
                  name="username"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-strong)] bg-white px-4 py-3 text-sm text-[var(--ink-primary)] outline-none transition focus:border-[#182932] focus:ring-2 focus:ring-[#182932]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-pass"
                  className="mb-1.5 block text-xs font-semibold text-[var(--ink-primary)]"
                >
                  Senha
                </label>
                <div className="relative">
                  <input
                    id="admin-pass"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    autoComplete={needsSetup ? "new-password" : "current-password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-white py-3 pr-11 pl-4 text-sm text-[var(--ink-primary)] outline-none transition focus:border-[#182932] focus:ring-2 focus:ring-[#182932]/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                    title={showPassword ? "Ocultar senha" : "Ver senha"}
                    className="absolute top-1/2 right-2.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--ink-muted)] transition hover:bg-slate-100 hover:text-[#182932]"
                  >
                    {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {loginError && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                className="min-h-[48px] w-full rounded-xl bg-[#182932] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#1f3743]"
              >
                {needsSetup ? "Criar acesso e entrar" : "Entrar no Painel"}
              </button>
            </form>

            <div className="mt-6 flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[#f7f9fa] px-3.5 py-2.5 text-[11px] text-[var(--ink-secondary)]">
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${
                  databaseMode ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              <span>
                {databaseMode
                  ? "Conectado ao Neon PostgreSQL"
                  : "Modo local (configure DATABASE_URL para Neon)"}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
            <span>© {new Date().getFullYear()} Novo Lar</span>
            <Link href="/" className="hidden hover:text-[#182932] lg:inline">
              Voltar para o site público →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const uniqueInterestClients = groupInterestsByClient(purchaseInterests).length;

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
          subtitle: "Clique em um cliente para abrir a ficha, avaliar etapas 11 e 12 e publicar propostas",
          icon: Users,
          badge: journeys.length,
        },
        {
          id: "agenda",
          label: "Agenda",
          subtitle: "Agendamentos do mês, dias e horários disponíveis e datas bloqueadas",
          icon: CalendarBlank,
        },
        {
          id: "interesses",
          label: "Interesses Imobiliários",
          subtitle: "Interesses agrupados por cliente e direcionados aos parceiros",
          icon: Handshake,
          badge: uniqueInterestClients,
        },
        {
          id: "privacidade",
          label: "Pedidos LGPD",
          subtitle: "Exclusão, cópia e correção de dados pedidas pelos titulares",
          icon: ShieldCheck,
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
          label: "Parceiros",
          subtitle: "Cadastro unificado de arquitetura, engenharia, assessoria de capital, construtores e imobiliário",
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
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label="Fechar menu lateral"
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[1px] lg:hidden"
        />
      )}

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
        <div
          className={`flex h-16 items-center border-b border-white/10 px-4 ${
            sidebarCollapsed && !mobileMenuOpen ? "justify-center" : "justify-between"
          }`}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            {!sidebarCollapsed || mobileMenuOpen ? (
              <div className="flex min-w-0 flex-col">
                <BrandLogo size={24} tone="light" />
                <p className="mt-0.5 truncate font-mono text-[9.5px] uppercase tracking-widest text-[#5cd5d9]">
                  Painel Admin
                </p>
              </div>
            ) : (
              <BrandMark size={34} variant="badge" animated />
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Fechar menu"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
          {navGroups.map((group) => (
            <div key={group.groupLabel}>
              {!sidebarCollapsed || mobileMenuOpen ? (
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
                            className="absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-[#5cd5d9]"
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

        <div className="space-y-2.5 border-t border-white/10 p-3">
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

          <button
            type="button"
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? "Expandir menu lateral" : "Recolher menu lateral"}
            title={sidebarCollapsed ? "Expandir menu" : "Recolher menu"}
            className={`hidden w-full items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-[#5cd5d9]/40 hover:bg-white/10 hover:text-[#5cd5d9] lg:flex ${
              sidebarCollapsed ? "justify-center px-2" : "justify-between"
            }`}
          >
            {!sidebarCollapsed && <span>Recolher menu</span>}
            {sidebarCollapsed ? (
              <CaretRight size={15} weight="bold" aria-hidden="true" />
            ) : (
              <CaretLeft size={15} weight="bold" aria-hidden="true" />
            )}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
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
              <h1 className="truncate text-base font-bold tracking-tight text-[var(--ink-primary)] sm:text-lg">
                {currentMeta.label}
              </h1>
              <p className="hidden truncate text-xs text-[var(--ink-secondary)] sm:block">
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <Link
              href="/"
              target="_blank"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] transition hover:bg-[var(--surface-canvas)] lg:hidden"
            >
              <ArrowSquareOut size={14} aria-hidden="true" />
              Site
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {activeTab === "dashboard" && <AdminDashboardTab />}
          {activeTab === "leads" && <AdminLeadsTab />}
          {activeTab === "agenda" && <AdminAgendaTab />}
          {activeTab === "imobiliario" && <AdminRealEstateTab />}
          {activeTab === "interesses" && <AdminInterestsTab />}
          {activeTab === "parceiros" && <AdminPartnersTab />}
          {activeTab === "privacidade" && <AdminPrivacyTab />}
        </main>
      </div>
    </div>
  );
}
