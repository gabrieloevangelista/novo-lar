"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CaretRight,
  Compass,
  HouseLine,
  List,
  MapTrifold,
  SignOut,
  UserCircle,
  X,
} from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import { computeJourneyProgress } from "@/lib/journeyEngine";
import { BrandLogo } from "@/components/BrandLogo";

export function AppHeader() {
  const pathname = usePathname();
  const { activeJourney } = usePlatform();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [clientUser, setClientUser] = useState<{ fullName: string; email: string } | null>(null);

  useEffect(() => {
    let active = true;
    const loadUser = () => {
      fetch("/api/auth/me", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { user?: { fullName: string; email: string } | null } | null) => {
          if (active) setClientUser(data?.user ?? null);
        })
        .catch(() => {
          // silencioso
        });
    };
    loadUser();
    window.addEventListener("novolar-auth-changed", loadUser);
    return () => {
      active = false;
      window.removeEventListener("novolar-auth-changed", loadUser);
    };
  }, []);

  const handleSignOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setClientUser(null);
    window.dispatchEvent(new Event("novolar-auth-changed"));
  };

  const progress = computeJourneyProgress(activeJourney);
  const isAdminRoute =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/login-administrativo") ||
    pathname.startsWith("/acesso-gestao-nl-8492");

  const navItems = [
    { href: "/", label: "Início", icon: HouseLine },
    { href: "/jornada", label: "Jornada", icon: Compass },
    { href: "/terrenos", label: "Loteamentos", icon: MapTrifold },
    { href: "/sobre", label: "Sobre", icon: HouseLine },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[var(--surface-strong)] text-[var(--ink-inverse)]">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex min-w-0 items-center text-[var(--ink-inverse)] transition-opacity duration-200 hover:opacity-95"
        >
          <BrandLogo size={34} animated />
        </Link>

        <nav aria-label="Navegação principal" className="hidden items-center gap-2 lg:flex">
          {navItems.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-3.5 py-2 text-sm transition-colors duration-200 whitespace-nowrap ${
                  isActive
                    ? "bg-white/10 font-medium text-[var(--accent-cyan)]"
                    : "text-white/80 hover:bg-white/5 hover:text-white"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          {!isAdminRoute && (
            <Link
              href="/jornada"
              className="hidden items-center gap-2 rounded-full border border-white/25 px-3.5 py-1.5 text-xs font-medium text-white transition-colors duration-200 hover:border-[var(--accent-cyan)] hover:text-[var(--accent-cyan)] sm:inline-flex"
            >
              <span>
                Etapa {String(Math.min(12, progress.currentStep)).padStart(2, "0")}/12
              </span>
              <span className="font-mono text-[var(--accent-cyan)]">
                {progress.percentComplete}%
              </span>
              <CaretRight size={13} aria-hidden="true" />
            </Link>
          )}

          {!isAdminRoute &&
            (clientUser ? (
              <div className="hidden items-center gap-1.5 rounded-full border border-white/20 bg-white/5 py-1 pr-1.5 pl-3 text-xs sm:inline-flex">
                <UserCircle size={15} weight="duotone" className="text-[var(--accent-cyan)]" aria-hidden="true" />
                <span className="max-w-[110px] truncate font-medium text-white">
                  {clientUser.fullName.split(" ")[0]}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  title="Sair da conta"
                  aria-label="Sair da conta"
                  className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white"
                >
                  <SignOut size={13} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:inline-flex">
                <Link
                  href="/entrar"
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-white/85 transition-colors hover:text-white"
                >
                  <UserCircle size={15} aria-hidden="true" />
                  <span>Entrar</span>
                </Link>
                <Link
                  href="/entrar?modo=cadastro"
                  className="inline-flex items-center rounded-full bg-[var(--accent-cyan)] px-3.5 py-1.5 text-xs font-semibold text-[#182932] transition-opacity hover:opacity-90"
                >
                  Cadastrar
                </Link>
              </div>
            ))}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/20 text-white lg:hidden"
          >
            {mobileMenuOpen ? (
              <X size={20} aria-hidden="true" />
            ) : (
              <List size={20} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Menu mobile"
          className="border-t border-white/10 bg-[var(--surface-strong-hover)] px-4 py-3 lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex min-h-[44px] items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium ${
                    isActive
                      ? "bg-white/10 text-[var(--accent-cyan)]"
                      : "text-white/85 hover:bg-white/5"
                  }`}
                >
                  <Icon size={18} weight={isActive ? "fill" : "regular"} aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
            {!isAdminRoute && (
              <Link
                href="/entrar"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-1 flex min-h-[44px] items-center gap-3 rounded-md border-t border-white/10 px-3 py-2.5 text-sm font-medium text-[var(--accent-cyan)] hover:bg-white/5"
              >
                <UserCircle size={18} aria-hidden="true" />
                {clientUser ? `Conta (${clientUser.fullName.split(" ")[0]})` : "Entrar / Criar conta"}
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
