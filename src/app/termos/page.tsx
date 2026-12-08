import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileText, Scales } from "@phosphor-icons/react/dist/ssr";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";

export const metadata: Metadata = {
  title: "Termos de Uso | Novo Lar",
  description:
    "Termos e Condições Gerais de Uso da plataforma Novo Lar, em conformidade com o Código Civil, Código de Defesa do Consumidor e Marco Civil da Internet.",
};

const LAST_UPDATED = "8 de dezembro de 2026";

export default function TermosPage() {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--surface-canvas)]">
      <AppHeader />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-primary)]"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Voltar ao início
          </Link>

          <Link
            href="/privacidade"
            className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
          >
            Ler Política de Privacidade (LGPD)
          </Link>
        </div>

        <article className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-xs sm:p-10">
          <header className="border-b border-[var(--border-subtle)] pb-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#182932]/8 px-3 py-1 text-xs font-semibold text-[#182932]">
              <Scales size={15} weight="duotone" aria-hidden="true" />
              Termos e Condições Gerais
            </div>

            <h1 className="mt-4 text-3xl tracking-tight text-[var(--ink-primary)] sm:text-4xl">
              Termos de Uso da Plataforma Novo Lar
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Estes Termos de Uso regulam o acesso e a utilização da plataforma{" "}
              <strong>Novo Lar</strong>, em conformidade com a legislação brasileira vigente,
              incluindo o <strong>Código Civil (Lei nº 10.406/2002)</strong>, o{" "}
              <strong>Código de Defesa do Consumidor (Lei nº 8.078/1990)</strong>, o{" "}
              <strong>Marco Civil da Internet (Lei nº 12.965/2014)</strong> e a{" "}
              <strong>LGPD (Lei nº 13.709/2018)</strong>.
            </p>

            <p className="mt-2 font-mono text-xs text-[var(--ink-muted)]">
              Última atualização: {LAST_UPDATED}
            </p>
          </header>

          <div className="mt-8 space-y-8 text-sm leading-relaxed text-[var(--ink-secondary)]">
            <section className="space-y-3">
              <h2 className="text-xl text-[var(--ink-primary)]">
                1. Objeto e Natureza da Plataforma
              </h2>
              <p>
                A <strong>Novo Lar</strong> é uma plataforma digital de organização, curadoria e
                planejamento de jornada para clientes interessados em viabilizar a construção de
                residências de alto padrão, oferecendo:
              </p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  Catálogo informativo de loteamentos, residenciais e condomínios fechados;
                </li>
                <li>
                  Estruturação passo a passo das etapas de viabilidade (dados iniciais, estratégia
                  financeira, terreno, arquitetura/projetos e cronograma);
                </li>
                <li>
                  Conexão, mediante solicitação do usuário, com arquitetos parceiros, consultores
                  financeiros e corretores/responsáveis comerciais dos empreendimentos.
                </li>
              </ul>
              <div className="rounded-xl border border-[#182932]/12 bg-[#f5f8fa] p-4">
                <div className="flex items-start gap-2.5">
                  <FileText
                    size={18}
                    weight="duotone"
                    className="mt-0.5 shrink-0 text-[var(--accent-primary)]"
                    aria-hidden="true"
                  />
                  <p className="text-xs leading-relaxed text-[var(--ink-primary)]">
                    <strong>Escopo e transparência:</strong> a Novo Lar não realiza cobrança,
                    intermediação financeira direta nem venda direta de lotes, imóveis ou obras.
                    Eventuais contratos de compra e venda de terrenos, projetos arquitetônicos,
                    engenharia ou execução de obra são celebrados diretamente entre o cliente e os
                    respectivos profissionais, loteadoras ou construtores contratados.
                  </p>
                </div>
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl text-[var(--ink-primary)]">
                2. Cadastro, Conta de Acesso e Veracidade das Informações
              </h2>
              <p>
                Ao preencher a jornada ou criar uma conta de acesso, o usuário declara ser maior de
                18 anos (ou devidamente representado) e compromete-se a fornecer informações
                verdadeiras, exatas e atualizadas.
              </p>
              <p>
                O usuário é responsável pela confidencialidade de suas credenciais de acesso e por
                toda atividade realizada em sua conta, devendo comunicar imediatamente a plataforma
                em caso de suspeita de acesso não autorizado.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl text-[var(--ink-primary)]">
                3. Envio de Documentos, Plantas e Mídias
              </h2>
              <p>
                Ao enviar plantas, projetos arquitetônicos, arquivos PDF/DWG, fotografias ou vídeos
                do terreno, o usuário declara possuir legitimidade e autorização para compartilhá-los
                com a finalidade exclusiva de análise de viabilidade e planejamento da obra.
              </p>
              <p>
                A Novo Lar utiliza tais arquivos exclusivamente para a condução da jornada do
                próprio cliente, conforme detalhado na{" "}
                <Link
                  href="/privacidade"
                  className="font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  Política de Privacidade
                </Link>
                .
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl text-[var(--ink-primary)]">
                4. Informações de Empreendimentos e Simulações
              </h2>
              <p>
                Os dados de loteamentos (metragens, infraestrutura, status comercial, avaliações do
                Google Maps e links oficiais) possuem caráter informativo e podem sofrer alterações
                pelas respectivas incorporadoras ou loteadoras sem aviso prévio.
              </p>
              <p>
                Estimativas de entrada, prazos e cronogramas exibidos na jornada constituem
                referências de planejamento e não representam proposta vinculante de crédito,
                aprovação bancária ou orçamento executivo final.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl text-[var(--ink-primary)]">
                5. Propriedade Intelectual
              </h2>
              <p>
                A marca <strong>Novo Lar</strong>, identidade visual, textos, código-fonte, layout
                e estrutura da jornada são protegidos pelas leis brasileiras de propriedade
                intelectual e direitos autorais (Lei nº 9.610/1998 e Lei nº 9.279/1996). É vedada
                a reprodução, raspagem automatizada ou utilização comercial não autorizada.
              </p>
              <p>
                Marcas, nomes comerciais e fotografias de empreendimentos de terceiros pertencem
                aos seus respectivos titulares e são exibidos estritamente para fins informativos e
                de identificação no catálogo.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl text-[var(--ink-primary)]">
                6. Atualizações e Foro Competente
              </h2>
              <p>
                Estes Termos podem ser atualizados periodicamente para refletir evoluções da
                plataforma ou alterações legislativas, mantendo sempre visível a data da última
                revisão.
              </p>
              <p>
                Estes Termos são regidos pelas leis da República Federativa do Brasil. Fica eleito
                o foro do domicílio do consumidor (quando aplicável o Código de Defesa do
                Consumidor) ou o foro da Comarca de São Paulo/SP para dirimir eventuais
                controvérsias.
              </p>
            </section>
          </div>
        </article>
      </main>

      <AppFooter />
    </div>
  );
}
