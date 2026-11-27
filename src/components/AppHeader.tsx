"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CaretRight,
  Compass,
  HouseLine,
  List,
  MapTrifold,
  X,
} from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import { computeJourneyProgress } from "@/lib/journeyEngine";

export function AppHeader() {
  const pathname = usePathname();
  const { activeJourney } = usePlatform();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const progress = computeJourneyProgress(activeJourney);
  const isAdminRoute =
    pathname.startsWith("/admin") || pathname.startsWith("/login-administrativo");

  const navItems = [
    { href: "/", label: "Início", icon: HouseLine },
    { href: "/jornada", label: "Mapa da Jornada", icon: Compass },
    { href: "/terrenos", label: "Loteamentos", icon: MapTrifold },
    { href: "/sobre", label: "Sobre", icon: HouseLine },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[var(--surface-strong)] text-[var(--ink-inverse)]">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-3 text-[var(--ink-inverse)] transition-opacity duration-200 hover:opacity-90"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/20 bg-white/5 text-[var(--accent-cyan)]">
            <HouseLine size={18} weight="regular" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <span className="block truncate text-base font-semibold tracking-tight">
              novo lar
            </span>
            <span className="hidden truncate text-[11px] text-white/65 sm:block">
              A Jornada para o seu novo lar no campo
            </span>
          </div>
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

        <div className="flex items-center gap-3">
          {!isAdminRoute && (
            <Link
              href="/jornada"
              className="hidden items-center gap-2 rounded-full border border-white/30 px-4 py-1.5 text-xs font-medium text-white transition-colors duration-200 hover:border-[var(--accent-cyan)] hover:text-[var(--accent-cyan)] sm:inline-flex"
            >
              <span>
                Etapa {String(progress.currentStep).padStart(2, "0")}/13
              </span>
              <span className="font-mono text-[var(--accent-cyan)]">
                {progress.percentComplete}%
              </span>
              <CaretRight size={13} aria-hidden="true" />
            </Link>
          )}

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
          </div>
        </nav>
      )}
    </header>
  );
}
