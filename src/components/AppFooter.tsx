import React from "react";
import Link from "next/link";
import { HouseLine } from "@phosphor-icons/react/dist/ssr";

const NAVIGATION_LINKS = [
  { href: "/", label: "Início" },
  { href: "/jornada", label: "Mapa da Jornada" },
  { href: "/terrenos", label: "Loteamentos" },
  { href: "/sobre", label: "Sobre a Novo Lar" },
  { href: "/privacidade", label: "Política de Privacidade (LGPD)" },
];

const REGION_LINKS = [
  { href: "/terrenos?regiao=itu-e-regiao", label: "Itu e Porto Feliz" },
  { href: "/terrenos?regiao=campinas-e-paulinia", label: "Campinas e Paulínia" },
  { href: "/terrenos?regiao=indaiatuba", label: "Indaiatuba" },
  { href: "/terrenos?regiao=jundiai-e-itupeva", label: "Jundiaí e Itupeva" },
  { href: "/terrenos?regiao=sorocaba-e-regiao", label: "Sorocaba e Região" },
  { href: "/terrenos?regiao=atibaia-e-regiao", label: "Atibaia e Bragança" },
];

export function AppFooter() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-white/10 bg-[var(--surface-strong)] text-[var(--ink-inverse)]">
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Identidade e escopo da plataforma */}
          <div className="space-y-4 lg:col-span-6">
            <Link
              href="/"
              className="inline-flex items-center gap-3 text-white transition-opacity duration-200 hover:opacity-90"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/20 bg-white/5 text-[var(--accent-cyan)]">
                <HouseLine size={18} weight="regular" aria-hidden="true" />
              </span>
              <div>
                <span className="block text-base font-semibold tracking-tight">
                  novo lar
                </span>
                <span className="block text-xs text-white/65">
                  A Jornada para o seu novo lar no campo
                </span>
              </div>
            </Link>

            <p className="max-w-[54ch] text-sm leading-relaxed text-white/75">
              A ponte desde a captação do recurso e definição do terreno até a organização dos
              projetos e a conexão com os construtores.
            </p>

            <p className="max-w-[58ch] rounded-[8px] border border-white/15 bg-white/5 p-3.5 text-xs leading-relaxed text-white/70">
              <strong className="font-semibold text-white">Nota de escopo:</strong> esta
              plataforma é responsável pela organização e condução das etapas de viabilização da
              construção. A execução técnica e a entrega física da casa são de responsabilidade
              exclusiva do construtor e dos profissionais contratados.
            </p>
          </div>

          {/* Navegação real */}
          <div className="lg:col-span-3">
            <h2 className="text-xs font-semibold text-[var(--accent-cyan)]">Plataforma</h2>
            <ul className="mt-3 space-y-2.5 text-sm">
              {NAVIGATION_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-white/80 transition-colors duration-200 hover:text-[var(--accent-cyan)]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Regiões prioritárias */}
          <div className="lg:col-span-3">
            <h2 className="text-xs font-semibold text-[var(--accent-cyan)]">
              Loteamentos no interior de SP
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm">
              {REGION_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-white/80 transition-colors duration-200 hover:text-[var(--accent-cyan)]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/10 pt-6 text-xs text-white/60 sm:flex-row sm:items-center">
          <p>© {currentYear} Novo Lar.</p>
          <p>Tratamento de dados em conformidade com a LGPD (Lei nº 13.709/2018).</p>
        </div>
      </div>
    </footer>
  );
}
