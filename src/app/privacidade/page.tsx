import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, LockKey, ShieldCheck } from "@phosphor-icons/react/dist/ssr";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { DATA_PROTECTION_OFFICER, LEGAL_ENTITY, RETENTION_PERIODS } from "@/lib/legalEntity";

export const metadata: Metadata = {
  title: "Política de Privacidade e LGPD | Novo Lar",
  description:
    "Política de Privacidade e Proteção de Dados Pessoais da plataforma Novo Lar em conformidade com a LGPD (Lei nº 13.709/2018), resoluções da ANPD e Marco Civil da Internet.",
};

const LAST_UPDATED = "22 de dezembro de 2026";

export default function PrivacidadePage() {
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
            href="/termos"
            className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
          >
            Ler Termos de Uso
          </Link>
        </div>

        <article className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 shadow-xs sm:p-10">
          <header className="border-b border-[var(--border-subtle)] pb-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#182932]/8 px-3 py-1 text-xs font-semibold text-[#182932]">
              <ShieldCheck size={15} weight="duotone" aria-hidden="true" />
              Conformidade LGPD • Lei nº 13.709/2018
            </div>

            <h1 className="mt-4 text-3xl tracking-tight text-[var(--ink-primary)] sm:text-4xl">
              Política de Privacidade e Proteção de Dados
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
              A <strong>Novo Lar</strong> trata os dados pessoais dos titulares com rigor técnico,
              transparência e segurança da informação, em total conformidade com a{" "}
              <strong>Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018, LGPD)</strong>,
              as resoluções vigentes da{" "}
              <strong>Autoridade Nacional de Proteção de Dados (ANPD)</strong> (incluindo as
              Resoluções CD/ANPD nº 15/2024 e nº 18/2024), o{" "}
              <strong>Marco Civil da Internet (Lei nº 12.965/2014)</strong> e o{" "}
              <strong>Código de Defesa do Consumidor (Lei nº 8.078/1990)</strong>.
            </p>

            <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4 text-xs leading-relaxed">
              <p className="font-semibold text-[var(--ink-primary)]">Controlador dos dados</p>
              <p className="mt-1">
                {LEGAL_ENTITY.corporateName} ({LEGAL_ENTITY.tradeName}), CNPJ {LEGAL_ENTITY.cnpj},{" "}
                {LEGAL_ENTITY.city}, responsável pelas decisões sobre o tratamento dos dados
                pessoais realizados na plataforma Novo Lar (Art. 5º, VI, LGPD).
              </p>
            </div>

            <p className="mt-3 font-mono text-xs text-[var(--ink-muted)]">
              Última atualização: {LAST_UPDATED}
            </p>
          </header>

          <div className="mt-8 space-y-8 text-sm leading-relaxed text-[var(--ink-secondary)]">
            <section className="space-y-3">
              <h2 className="text-xl text-[var(--ink-primary)]">
                1. Quais dados pessoais coletamos
              </h2>
              <p>
                Coletamos apenas os dados estritamente necessários para estruturar o planejamento
                da sua residência, organizar sua jornada de viabilidade e conectar você aos
                profissionais solicitados (princípio da necessidade, Art. 6º, III, LGPD):
              </p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Dados de identificação e contato:</strong> nome completo, e-mail,
                  telefone/WhatsApp, cidade e estado.
                </li>
                <li>
                  <strong>Dados de planejamento financeiro e de obra:</strong> faixa estimada de
                  investimento, modalidade pretendida (recursos próprios ou financiamento),
                  percentual planejado de entrada e cronograma desejado.{" "}
                  <em>
                    Não solicitamos senhas bancárias, números de cartão de crédito ou dados
                    sigilosos de movimentação bancária dentro da plataforma.
                  </em>
                </li>
                <li>
                  <strong>Dados do terreno e arquivos técnicos:</strong> região ou loteamento de
                  interesse, status de posse do lote, fotos, vídeos e documentos técnicos (plantas,
                  arquivos PDF/DWG) enviados voluntariamente pelo titular.
                </li>
                <li>
                  <strong>Registros de acesso e segurança:</strong> protocolo da jornada, data/hora
                  de envio, consentimentos registrados e registros técnicos mínimos exigidos pelo
                  Art. 15 do Marco Civil da Internet.
                </li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl text-[var(--ink-primary)]">
                2. Finalidades e Bases Legais do Tratamento (Art. 7º da LGPD)
              </h2>
              <p>Todo tratamento de dados realizado pela Novo Lar está amparado em base legal específica:</p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Procedimentos preliminares relacionados a contrato (Art. 7º, V):</strong>{" "}
                  organizar a ficha de viabilidade, gerar o protocolo da jornada e estruturar o
                  atendimento solicitado pelo cliente.
                </li>
                <li>
                  <strong>Consentimento expresso do titular (Art. 7º, I):</strong> compartilhar seu
                  contato ou interesse com arquitetos curados, corretores responsáveis por
                  loteamentos ou consultores financeiros, sempre mediante ação explícita do usuário.
                </li>
                <li>
                  <strong>Cumprimento de obrigação legal ou regulatória (Art. 7º, II):</strong>{" "}
                  guarda de registros de acesso e atendimento a ordens judiciais ou requisições da
                  ANPD.
                </li>
                <li>
                  <strong>Legítimo interesse (Art. 7º, IX):</strong> prevenção contra fraudes,
                  proteção contra acessos não autorizados e melhoria contínua de segurança e
                  estabilidade da plataforma.
                </li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl text-[var(--ink-primary)]">
                3. Compartilhamento Controlado de Dados
              </h2>
              <p>
                A <strong>Novo Lar nunca vende, aluga ou comercializa</strong> dados pessoais de
                seus usuários. O compartilhamento ocorre exclusivamente nas hipóteses abaixo:
              </p>
              <p>
                <strong>Cotações:</strong> são feitas pela própria equipe da Novo Lar. Para pedir
                preço a um fornecedor, informamos apenas o que descreve a obra, sem os seus dados de
                identificação e contato.
              </p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>
                  <strong>Parceiros escolhidos pelo titular:</strong> arquitetos parceiros,
                  corretores/loteadoras credenciadas ou consultores financeiros, somente quando o
                  próprio usuário solicita contato, indicação ou agendamento de visita.
                </li>
                <li>
                  <strong>Operadores de infraestrutura em nuvem:</strong> provedores de hospedagem
                  e banco de dados com padrões internacionais de segurança (TLS 1.3, criptografia
                  em repouso e isolamento de ambiente), vinculados contratualmente ao sigilo e à
                  proteção de dados.
                </li>
                <li>
                  <strong>Medição de audiência:</strong> ferramentas do Google (Tag Manager e
                  Analytics), carregadas somente se o visitante aceitar os cookies de desempenho.
                </li>
                <li>
                  <strong>Assistentes de conversa:</strong> quando o usuário conecta a própria conta
                  ao Claude ou ao ChatGPT, o que ele escreve também é tratado pela empresa do
                  assistente escolhido.
                </li>
                <li>
                  <strong>Autoridades competentes:</strong> mediante obrigação legal, regulatória
                  ou determinação judicial.
                </li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl text-[var(--ink-primary)]">
                4. Segurança da Informação e Prevenção de Incidentes
              </h2>
              <div className="rounded-xl border border-[#182932]/12 bg-[#f5f8fa] p-4">
                <div className="flex items-start gap-2.5">
                  <LockKey
                    size={18}
                    weight="duotone"
                    className="mt-0.5 shrink-0 text-[var(--accent-primary)]"
                    aria-hidden="true"
                  />
                  <p className="text-xs leading-relaxed text-[var(--ink-primary)]">
                    Adotamos medidas técnicas e administrativas alinhadas às melhores práticas de
                    segurança (Art. 46 da LGPD): comunicação criptografada ponta a ponta via
                    HTTPS/TLS, banco de dados PostgreSQL isolado com criptografia em repouso,
                    controle de acesso restrito por função e segregação de rotas administrativas.
                  </p>
                </div>
              </div>
              <p>
                Em conformidade com a <strong>Resolução CD/ANPD nº 15/2024</strong>, caso ocorra
                qualquer incidente de segurança que possa acarretar risco ou dano relevante aos
                titulares, a Novo Lar adotará medidas imediatas de contenção e comunicará a ANPD e
                os titulares afetados dentro dos prazos legais aplicáveis.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl text-[var(--ink-primary)]">
                5. Direitos do Titular dos Dados (Art. 18 da LGPD)
              </h2>
              <p>
                Você pode exercer, a qualquer momento e gratuitamente, todos os direitos previstos
                na LGPD:
              </p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>Confirmação da existência de tratamento e acesso integral aos seus dados;</li>
                <li>Correção de dados incompletos, inexatos ou desatualizados;</li>
                <li>
                  Anonimização, bloqueio ou eliminação de dados desnecessários, excessivos ou
                  tratados em desconformidade com a lei;
                </li>
                <li>Portabilidade dos dados a outro fornecedor de serviço ou produto;</li>
                <li>
                  Eliminação dos dados tratados com base no seu consentimento, ressalvadas as
                  hipóteses legais de guarda obrigatória (Art. 16 da LGPD);
                </li>
                <li>
                  Informação sobre entidades públicas e privadas com as quais realizamos uso
                  compartilhado de dados;
                </li>
                <li>Revogação do consentimento a qualquer momento.</li>
              </ul>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl text-[var(--ink-primary)]">
                6. Prazo de Retenção e Armazenamento Local
              </h2>
              <p>
                Guardamos cada tipo de dado apenas pelo tempo necessário para a finalidade
                informada. Ao fim do prazo, os dados são eliminados ou anonimizados, salvo as
                hipóteses de guarda previstas no Art. 16 da LGPD:
              </p>
              <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-semibold">Dado</th>
                      <th scope="col" className="px-3 py-2 font-semibold">Prazo de guarda</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {RETENTION_PERIODS.map((item) => (
                      <tr key={item.data} className="align-top">
                        <td className="px-3 py-2.5 text-[var(--ink-primary)]">{item.data}</td>
                        <td className="px-3 py-2.5">{item.period}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p>
                Para conveniência do preenchimento, o rascunho da sua jornada também pode ser salvo
                temporariamente no armazenamento local do seu navegador, podendo ser limpo a
                qualquer momento pelo próprio usuário.
              </p>
            </section>

            <section className="space-y-3">
              <h2 className="text-xl text-[var(--ink-primary)]">
                7. Encarregado pelo Tratamento de Dados Pessoais (DPO)
              </h2>
              <p>
                Em conformidade com o Art. 41 da LGPD e a{" "}
                <strong>Resolução CD/ANPD nº 18/2024</strong>, disponibilizamos canal direto para
                receber solicitações de titulares, dúvidas sobre privacidade, pedidos de exclusão
                ou revogação de consentimento:
              </p>
              <Link
                href="/privacidade/solicitacao"
                className="inline-flex min-h-[44px] items-center rounded-xl bg-[var(--surface-strong)] px-5 text-xs font-bold text-white"
              >
                Pedir exclusão ou consulta dos meus dados
              </Link>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4 text-xs">
                <p className="font-semibold text-[var(--ink-primary)]">
                  Canal do Encarregado (DPO) | Novo Lar
                </p>
                <p className="mt-1">
                  Encarregado: <strong>{DATA_PROTECTION_OFFICER.name}</strong>
                </p>
                <p className="mt-1">
                  E-mail:{" "}
                  <a
                    href={`mailto:${DATA_PROTECTION_OFFICER.email}`}
                    className="font-semibold text-[var(--accent-primary)] hover:underline"
                  >
                    {DATA_PROTECTION_OFFICER.email}
                  </a>
                </p>
                <p className="mt-1 text-[var(--ink-muted)]">
                  Prazo de resposta para solicitações de titulares: até 15 (quinze) dias corridos,
                  nos termos do Art. 19 da LGPD.
                </p>
              </div>
            </section>
          </div>
        </article>
      </main>

      <AppFooter />
    </div>
  );
}
