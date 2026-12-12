"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, HouseLine, Info, MapTrifold, UserCircle } from "@phosphor-icons/react";

const TABS = [
  { href: "/", label: "Início", icon: HouseLine },
  { href: "/terrenos", label: "Loteamentos", icon: MapTrifold },
  { href: "/jornada", label: "Jornada", icon: Compass },
  { href: "/sobre", label: "Sobre", icon: Info },
  { href: "/entrar", label: "Conta", icon: UserCircle },
];

// Rotas onde a tab bar não aparece: fluxo do formulário (tem navegação própria) e área administrativa
const HIDDEN_PREFIXES = ["/jornada", "/admin", "/login-administrativo", "/acesso-gestao-nl-8492"];

export function MobileTabBar() {
  const pathname = usePathname() || "/";
  const hidden = HIDDEN_PREFIXES.some((p) => pathname.startsWith(p));

  useEffect(() => {
    document.body.classList.toggle("has-tabbar", !hidden);
    return () => document.body.classList.remove("has-tabbar");
  }, [hidden]);

  if (hidden) return null;

  return (
    <>
      {/* Espaço reservado para o conteúdo não ficar por baixo da barra */}
      <div aria-hidden="true" className="h-[var(--tabbar-offset)] lg:hidden" />

      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#182932]/10 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <ul className="mx-auto grid h-16 max-w-lg grid-cols-5">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
            return (
              <li key={tab.href}>
                <Link
                  href={tab.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex h-full flex-col items-center justify-center gap-1 text-[10.5px] font-medium transition-colors ${
                    isActive ? "text-[#182932]" : "text-[var(--ink-muted)] active:text-[#182932]"
                  }`}
                >
                  <span
                    className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                      isActive ? "bg-[#e6f7f8]" : ""
                    }`}
                  >
                    <Icon size={21} weight={isActive ? "fill" : "regular"} aria-hidden="true" />
                  </span>
                  <span className="leading-none">{tab.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
