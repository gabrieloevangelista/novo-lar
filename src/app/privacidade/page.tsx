import React from "react";
import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";

export default function PrivacidadePage() {
  return (
    <div className="min-h-[100dvh] bg-[var(--surface-canvas)]">
      <AppHeader />
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="space-y-6 rounded-2xl border border-[var(--border-subtle)] bg-white p-6 sm:p-8">
          <div className="border-b border-[var(--border-subtle)] pb-4">
            <p className="font-mono text-xs font-semibold uppercase text-[var(--accent-primary)]">
              LGPD • Lei nº 13.709/2018
            </p>
            <h1 className="mt-1.5 text-2xl font-bold text-[var(--ink-primary)]">
              Política de Privacidade e Tratamento de Dados
            </h1>
          </div>

          <div className="space-y-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
            <p>
              A plataforma <strong>Novo Lar</strong> coleta e trata exclusivamente os dados
              necessários para organizar o planejamento financeiro, a identificação ou busca de
              terrenos e a avaliação técnica e comercial da sua construção.
            </p>
            <h2 className="text-base font-bold text-[var(--ink-primary)]">
              1. Finalidade dos dados coletados
            </h2>
            <p>
              Seus dados pessoais, informações financeiras declaradas, localização do lote, projetos
              arquitetônicos/estruturais, fotos e agendamentos são utilizados para gerar seu
              protocolo único, permitir a avaliação técnica pela equipe e elaborar propostas
              comerciais.
            </p>
            <h2 className="text-base font-bold text-[var(--ink-primary)]">
              2. Compartilhamento com parceiros mediante solicitação
            </h2>
            <p>
              O encaminhamento a consultores financeiros, corretores, loteadoras, profissionais
              técnicos (arquitetos e engenheiros) e construtores parceiros ocorre para viabilizar
              sua construção e apenas conforme o avanço da sua jornada ou solicitação explícita.
            </p>
            <h2 className="text-base font-bold text-[var(--ink-primary)]">
              3. Segurança e armazenamento
            </h2>
            <p>
              Documentos, plantas e fotografias enviados pelo cliente são mantidos em ambiente
              isolado com controle de acesso administrativo e histórico de alterações auditável. A
              plataforma não solicita senhas bancárias nem realiza cobranças financeiras diretas.
            </p>
            <h2 className="text-base font-bold text-[var(--ink-primary)]">
              4. Escopo de atuação da plataforma
            </h2>
            <p>
              A plataforma atua exclusivamente na organização, qualificação e condução das etapas
              de viabilização da construção (captação de recursos, identificação ou busca de
              terrenos, organização de projetos e conexão com construtores). A plataforma não
              executa obras nem é responsável pela entrega física da casa, que compete diretamente
              ao construtor e aos profissionais contratados pelo cliente.
            </p>
          </div>

          <div className="pt-4">
            <Link
              href="/jornada"
              className="inline-flex min-h-[44px] items-center rounded-xl bg-[var(--accent-primary)] px-6 py-2.5 text-xs font-bold uppercase text-white"
            >
              Voltar para a Jornada
            </Link>
          </div>
        </div>
      </main>
      <AppFooter />
    </div>
  );
}
