import React from "react";
import Link from "next/link";
import { ArrowLeft, Compass, MapTrifold } from "@phosphor-icons/react/dist/ssr";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { BrandMark } from "@/components/BrandLogo";

export default function NotFound() {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      <AppHeader />

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6 lg:py-24">
        <div className="flex flex-col items-center">
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#182932] shadow-sm">
            <BrandMark size={38} variant="minimal" tone="light" animated />
          </div>

          <span className="inline-flex items-center rounded-full border border-[#d6e2e7] bg-white px-3.5 py-1 font-mono text-xs font-semibold tracking-widest text-[#182932]">
            ERRO 404
          </span>

          <h1 className="mt-5 text-3xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-5xl">
            Este caminho ainda não leva ao seu novo lar.
          </h1>

          <p className="mt-4 max-w-[50ch] text-sm leading-relaxed text-[var(--ink-muted)] sm:text-base">
            A página que você procurou pode ter mudado de endereço ou não existe mais. Escolha por
            onde prefere continuar sua jornada:
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/"
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#182932] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1f3743]"
            >
              <ArrowLeft size={16} weight="bold" aria-hidden="true" />
              Voltar ao início
            </Link>

            <Link
              href="/jornada"
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-white px-5 py-2.5 text-sm font-semibold text-[#182932] transition-colors hover:border-[#182932] hover:bg-[#f2f6f8]"
            >
              <Compass size={17} weight="duotone" aria-hidden="true" />
              Iniciar Jornada
            </Link>

            <Link
              href="/terrenos"
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-white px-5 py-2.5 text-sm font-semibold text-[#182932] transition-colors hover:border-[#182932] hover:bg-[#f2f6f8]"
            >
              <MapTrifold size={17} weight="duotone" aria-hidden="true" />
              Ver Loteamentos
            </Link>
          </div>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}
