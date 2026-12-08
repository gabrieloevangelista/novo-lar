import React from "react";
import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { BrandLogo } from "@/components/BrandLogo";

export const metadata = {
  title: "Sobre | Novo Lar",
  description:
    "Conheça o problema que a Novo Lar resolve e por que a plataforma nasceu para viabilizar construções no interior de São Paulo.",
};

export default function SobrePage() {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--surface-canvas)]">
      <AppHeader />

      <main className="flex-1">
        {/* Abertura editorial */}
        <section className="bg-white border-b border-[var(--border-subtle)]">
          <div className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <div className="mb-4">
                  <BrandLogo size={28} tone="dark" />
                </div>
                <h1 className="mt-2 text-3xl font-normal tracking-tight text-[var(--ink-primary)] sm:text-5xl lg:leading-[1.12]">
                  Por que a Novo Lar nasceu.
                </h1>
                <p className="mt-5 max-w-[56ch] text-base leading-relaxed text-[var(--ink-muted)]">
                  Quase todo mundo que decide construir uma casa no interior de São Paulo começa
                  pela mesma pergunta: <em>&ldquo;Quanto custa construir o metro quadrado?&rdquo;</em>
                </p>
                <p className="mt-4 max-w-[56ch] text-base leading-relaxed text-[var(--ink-muted)]">
                  Mas quem já tentou tirar uma obra do papel sabe que o verdadeiro gargalo raramente
                  está em um número isolado. O projeto trava antes mesmo do primeiro tijolo, por
                  falta de uma ordem clara entre dinheiro, terreno, projetos e construtores.
                </p>
              </div>

              <div className="lg:col-span-6">
                <div className="revo-photo-wrap overflow-hidden rounded-[16px] border border-[var(--border-subtle)] bg-[var(--surface-subtle)]">
                  <img
                    src="/images/sobre-lar-campo.jpg"
                    alt="Casa contemporânea no campo com varanda integrada à natureza no interior de São Paulo"
                    width={1200}
                    height={750}
                    className="revo-photo aspect-[16/10] w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* O problema que resolvemos */}
        <section className="py-14 lg:py-20">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
            <div className="max-w-[66ch]">
              <h2 className="text-2xl font-normal tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                O problema que a plataforma resolve
              </h2>
              <p className="mt-3 text-base leading-relaxed text-[var(--ink-muted)]">
                Construir um lar no campo envolve decisões caras e interdependentes. Sem método, o
                cliente acaba lidando sozinho com pontas soltas que não conversam entre si:
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="rounded-[12px] border border-[var(--border-subtle)] bg-white p-6">
                <span className="font-mono text-xs font-semibold text-[var(--ink-secondary)]">
                  01
                </span>
                <h3 className="mt-2 text-base font-semibold text-[var(--ink-primary)]">
                  Capital sem estruturação
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                  Muitas famílias têm capacidade financeira, mas não sabem qual caminho faz mais
                  sentido entre capital próprio, Financiamento Caixa, consórcio ou Home Equity.
                </p>
              </div>

              <div className="rounded-[12px] border border-[var(--border-subtle)] bg-white p-6">
                <span className="font-mono text-xs font-semibold text-[var(--ink-secondary)]">
                  02
                </span>
                <h3 className="mt-2 text-base font-semibold text-[var(--ink-primary)]">
                  Terreno desconectado do orçamento
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                  Escolher um loteamento sem avaliar topografia, padrão construtivo exigido pelo
                  condomínio e viabilidade financeira gera surpresas caras na hora de projetar.
                </p>
              </div>

              <div className="rounded-[12px] border border-[var(--border-subtle)] bg-white p-6">
                <span className="font-mono text-xs font-semibold text-[var(--ink-secondary)]">
                  03
                </span>
                <h3 className="mt-2 text-base font-semibold text-[var(--ink-primary)]">
                  Distância até construtores qualificados
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-muted)]">
                  Sem dossiê organizado (recurso, terreno, projetos e cronograma), bons construtores
                  não conseguem elaborar propostas sérias e comparáveis.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Como a Novo Lar funciona na prática */}
        <section className="border-t border-[var(--border-subtle)] bg-white py-14 lg:py-20">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-[14px] border border-[var(--border-subtle)] bg-[var(--surface-subtle)]">
                  <img
                    src="/images/casa-medio-padrao.jpg"
                    alt="Residência moderna de médio e alto padrão em loteamento do interior paulista"
                    width={1200}
                    height={750}
                    className="aspect-[16/10] w-full object-cover"
                  />
                </div>
              </div>

              <div className="space-y-5 lg:col-span-7">
                <h2 className="text-2xl font-normal tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                  A ponte desde a captação do recurso até a conexão com os construtores
                </h2>
                <p className="text-base leading-relaxed text-[var(--ink-muted)]">
                  A Novo Lar nasceu para substituir formulários soltos por uma trilha visual de 12
                  etapas reais. Primeiro entendemos a estrutura financeira. Depois ajudamos a
                  identificar o terreno ou conectar você a loteamentos reais no interior de São
                  Paulo. Em seguida organizamos projetos, previsão de início, avaliação técnica e
                  proposta comercial.
                </p>
                <div className="rounded-[10px] border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5">
                  <p className="text-sm font-semibold text-[var(--ink-primary)]">
                    Transparência sobre o nosso papel
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
                    A Novo Lar é responsável por organizar, qualificar e conduzir todas as etapas
                    de viabilização até a conexão comercial. A execução da obra e a entrega física
                    da casa competem exclusivamente ao construtor e aos profissionais contratados
                    por você.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <Link
                    href="/jornada"
                    className="inline-flex min-h-[46px] items-center justify-center rounded-[8px] bg-[var(--surface-strong)] px-6 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-[var(--surface-strong-hover)]"
                  >
                    Começar minha jornada
                  </Link>
                  <Link
                    href="/terrenos"
                    className="inline-flex min-h-[46px] items-center justify-center rounded-[8px] border border-[var(--surface-strong)] bg-white px-6 py-2.5 text-sm font-medium text-[var(--surface-strong)] transition-colors duration-200 hover:bg-[var(--surface-subtle)]"
                  >
                    Explorar loteamentos
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <AppFooter />
    </div>
  );
}
