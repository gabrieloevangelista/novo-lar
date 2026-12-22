"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowSquareOut,
  Check,
  Info,
  Minus,
  Scales,
  Warning,
  WhatsappLogo,
  X,
} from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import { buildWhatsAppUrl, formatCurrencyBRL } from "@/lib/integrations";
import {
  CAPITAL_COMMISSION_NOTICE,
  CAPITAL_COMPARE_MAX,
  CAPITAL_COMPARE_NOTE,
  CAPITAL_OPTIONS,
  CAPITAL_PRIVACY_NOTE,
  CAPITAL_REFERENCE_NOTE,
  CAPITAL_REFERENCE_REVIEWED_AT,
  CAPITAL_SCREENING,
  CAPITAL_TOP_NOTICE,
  type CapitalOption,
  type CapitalOptionId,
  type ScreeningKey,
} from "@/data/capital-options";
import {
  CAPITAL_ANSWER_PREFIX,
  CAPITAL_INTERESTS_KEY,
  parseInterestIds,
  recommendCapital,
} from "@/lib/capitalRecommendation";

const ROADMAP: Array<{ title: string; text: string }> = [
  {
    title: "Captar o capital",
    text: "Entender como levantar o dinheiro da obra, que é esta etapa.",
  },
  {
    title: "Escolher o projeto",
    text: "Ter engenheiro ou arquiteto de confiança, ou receber uma indicação do novo-lar.",
  },
  {
    title: "Aprovar na prefeitura",
    text: "O profissional cuida da aprovação do projeto e do alvará.",
  },
  {
    title: "Sondagem do solo",
    text: "Estudo do terreno que define como a obra vai apoiar no chão.",
  },
  {
    title: "Projeto estrutural",
    text: "Define pilares, vigas e a tecnologia construtiva.",
  },
  {
    title: "Escolher a mão de obra",
    text: "Equipe qualificada, com acompanhamento técnico do início ao fim.",
  },
];

function formatReviewDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

function parseMoney(raw: string): number {
  const digits = raw.replace(/\D/g, "");
  return digits ? Number(digits) : 0;
}

/** Conta simples da carta contemplada: ágio + já pago + falta pagar contra o valor da carta. */
function ContemplatedLetterCalc() {
  const [letter, setLetter] = useState("");
  const [paid, setPaid] = useState("");
  const [remaining, setRemaining] = useState("");
  const [premiumPct, setPremiumPct] = useState("30");

  const letterValue = parseMoney(letter);
  const paidValue = parseMoney(paid);
  const remainingValue = parseMoney(remaining);
  const pct = Math.min(100, Math.max(0, Number(premiumPct) || 0));
  const premium = Math.round((paidValue * pct) / 100);
  const total = premium + paidValue + remainingValue;
  const ready = letterValue > 0 && (paidValue > 0 || remainingValue > 0);

  const field = (
    id: string,
    label: string,
    value: string,
    set: (v: string) => void
  ) => (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]">
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value ? formatCurrencyBRL(parseMoney(value)) : ""}
        onChange={(e) => set(e.target.value)}
        placeholder="R$ 0"
        className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2.5 text-sm"
      />
    </div>
  );

  return (
    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4">
      <p className="text-sm font-bold text-[var(--ink-primary)]">Conta simples da carta contemplada</p>
      <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
        Ágio + parcelas já pagas + parcelas que faltam, contra o valor da carta. Simulação
        ilustrativa, não é oferta.
      </p>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {field("cap-letter", "Valor da carta", letter, setLetter)}
        {field("cap-paid", "Já pago pelo vendedor", paid, setPaid)}
        {field("cap-remaining", "Parcelas que faltam", remaining, setRemaining)}
        <div>
          <label
            htmlFor="cap-premium"
            className="mb-1 block text-xs font-semibold text-[var(--ink-secondary)]"
          >
            Ágio estimado (% do que já foi pago)
          </label>
          <input
            id="cap-premium"
            type="number"
            min={0}
            max={100}
            value={premiumPct}
            onChange={(e) => setPremiumPct(e.target.value)}
            className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2.5 text-sm"
          />
        </div>
      </div>
      {ready && (
        <dl className="mt-3 space-y-1 text-xs text-[var(--ink-secondary)]">
          <div className="flex justify-between gap-3">
            <dt>Ágio estimado</dt>
            <dd className="font-mono font-semibold">{formatCurrencyBRL(premium)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>Ágio + já pago + falta pagar</dt>
            <dd className="font-mono font-semibold">{formatCurrencyBRL(total)}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt>Valor da carta</dt>
            <dd className="font-mono font-semibold">{formatCurrencyBRL(letterValue)}</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-[var(--border-subtle)] pt-1">
            <dt>Custo acima do valor da carta</dt>
            <dd className="font-mono font-bold text-[var(--ink-primary)]">
              {formatCurrencyBRL(Math.max(0, total - letterValue))}
            </dd>
          </div>
        </dl>
      )}
    </div>
  );
}

function OptionCard({
  option,
  matches,
  extraBadge,
  interested,
  compared,
  compareDisabled,
  onToggleInterest,
  onToggleCompare,
}: {
  option: CapitalOption;
  matches: boolean;
  extraBadge?: string;
  interested: boolean;
  compared: boolean;
  compareDisabled: boolean;
  onToggleInterest: () => void;
  onToggleCompare: () => void;
}) {
  return (
    <article
      aria-labelledby={`cap-${option.id}-title`}
      className="rounded-xl border border-[var(--border-subtle)] bg-white p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        {matches && (
          <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-bold text-[var(--accent-primary)]">
            Combina com o seu perfil
          </span>
        )}
        {option.badge && (
          <span className="rounded-full bg-[var(--surface-strong)] px-2.5 py-1 text-[11px] font-bold text-[var(--ink-inverse)]">
            {option.badge}
          </span>
        )}
        {extraBadge && (
          <span className="rounded-full bg-[var(--status-waiting-bg)] px-2.5 py-1 text-[11px] font-bold text-[var(--status-waiting)]">
            {extraBadge}
          </span>
        )}
      </div>
      <h3
        id={`cap-${option.id}-title`}
        className="mt-2 text-base font-bold leading-snug text-[var(--ink-primary)]"
      >
        {option.title}
      </h3>
      <p className="mt-1 text-sm leading-relaxed text-[var(--ink-secondary)]">{option.summary}</p>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <h4 className="text-xs font-bold tracking-wide text-[var(--ink-primary)] uppercase">
            Vantagens
          </h4>
          <ul className="mt-2 space-y-1.5">
            {option.pros.map((item) => (
              <li key={item} className="flex gap-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                <Check size={14} weight="light" className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="text-xs font-bold tracking-wide text-[var(--ink-primary)] uppercase">
            Desvantagens
          </h4>
          <ul className="mt-2 space-y-1.5">
            {option.cons.map((item) => (
              <li key={item} className="flex gap-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                <Minus size={14} weight="light" className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <dl className="mt-4 space-y-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
        <div>
          <dt className="font-bold text-[var(--ink-primary)]">Para quem serve</dt>
          <dd>{option.whoFor}</dd>
        </div>
        <div>
          <dt className="font-bold text-[var(--ink-primary)]">Referência de custo e prazo</dt>
          <dd>{option.reference}</dd>
        </div>
        <div>
          <dt className="font-bold text-[var(--ink-primary)]">O que costuma ser exigido</dt>
          <dd>{option.requirements}</dd>
        </div>
      </dl>

      {option.warning && (
        <div
          role="note"
          className="mt-4 flex gap-2 rounded-lg bg-[var(--status-waiting-bg)] p-3 text-xs leading-relaxed text-[var(--status-waiting)]"
        >
          <Warning size={16} weight="light" className="mt-0.5 shrink-0" aria-hidden="true" />
          <span className="font-semibold">{option.warning}</span>
        </div>
      )}

      {option.id === "carta-contemplada" && (
        <div className="mt-4">
          <ContemplatedLetterCalc />
        </div>
      )}

      <p className="mt-3 text-[11px] text-[var(--ink-muted)]">{CAPITAL_REFERENCE_NOTE}</p>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleInterest}
          aria-pressed={interested}
          className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors ${
            interested
              ? "bg-[var(--accent-soft)] text-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]"
              : "bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-hover)]"
          }`}
        >
          {interested && <Check size={16} weight="bold" aria-hidden="true" />}
          {interested ? "Interesse marcado" : "Tenho interesse"}
        </button>
        <a
          href={option.learnMoreUrl}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-[var(--ink-primary)] underline underline-offset-4"
        >
          Saber mais
          <ArrowSquareOut size={15} aria-hidden="true" />
          <span className="sr-only">(abre o site oficial em outra aba)</span>
        </a>
        <label
          className={`ml-auto inline-flex min-h-[44px] cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)] ${
            compareDisabled && !compared ? "opacity-50" : ""
          }`}
        >
          <input
            type="checkbox"
            checked={compared}
            disabled={compareDisabled && !compared}
            onChange={onToggleCompare}
            className="h-4 w-4 accent-[#182932]"
          />
          Comparar
        </label>
      </div>
    </article>
  );
}

function CompareView({
  options,
  onClose,
}: {
  options: CapitalOption[];
  onClose: () => void;
}) {
  const rows: Array<{ label: string; get: (o: CapitalOption) => string }> = [
    { label: "Velocidade", get: (o) => o.compare.speed },
    { label: "Custo de referência", get: (o) => o.compare.cost },
    { label: "Risco", get: (o) => o.compare.risk },
    { label: "Exige terreno, imóvel ou saldo", get: (o) => o.compare.asset },
    { label: "O que costuma ser exigido", get: (o) => o.requirements },
  ];
  return (
    <section
      aria-labelledby="cap-compare-heading"
      className="rounded-xl border border-[var(--border-strong)] bg-white p-4 sm:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 id="cap-compare-heading" className="text-base font-bold text-[var(--ink-primary)]">
          Comparativo lado a lado
        </h3>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-semibold"
        >
          <X size={14} aria-hidden="true" />
          Fechar
        </button>
      </div>
      <div
        className={`mt-4 grid grid-cols-1 gap-4 ${
          options.length === 3 ? "md:grid-cols-3" : options.length === 2 ? "md:grid-cols-2" : ""
        }`}
      >
        {options.map((o) => (
          <div key={o.id} className="rounded-lg bg-[var(--surface-canvas)] p-3.5">
            <p className="text-sm font-bold text-[var(--ink-primary)]">{o.title}</p>
            <dl className="mt-3 space-y-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              {rows.map((row) => (
                <div key={row.label}>
                  <dt className="font-bold text-[var(--ink-primary)]">{row.label}</dt>
                  <dd>{row.get(o)}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
      <p className="mt-4 flex gap-2 text-xs font-semibold text-[var(--ink-secondary)]">
        <Info size={16} weight="light" className="mt-0.5 shrink-0" aria-hidden="true" />
        {CAPITAL_COMPARE_NOTE}
      </p>
      <p className="mt-2 text-[11px] text-[var(--ink-muted)]">{CAPITAL_REFERENCE_NOTE}</p>
    </section>
  );
}

export function CapitalizationGuide() {
  const { activeJourney, updateActiveJourney } = usePlatform();
  const answers = activeJourney.financial.answers;
  const [compareIds, setCompareIds] = useState<CapitalOptionId[]>([]);
  const [showCompare, setShowCompare] = useState(false);

  const screening = useMemo(() => {
    const out: Partial<Record<ScreeningKey, string>> = {};
    for (const q of CAPITAL_SCREENING) {
      const v = answers[`${CAPITAL_ANSWER_PREFIX}${q.key}`];
      if (typeof v === "string" && v) out[q.key] = v;
    }
    return out;
  }, [answers]);

  const recommendation = useMemo(() => recommendCapital(screening), [screening]);
  const interestIds = parseInterestIds(answers[CAPITAL_INTERESTS_KEY]);
  const screeningDone = CAPITAL_SCREENING.every((q) => screening[q.key]);
  const hasModality = Boolean(activeJourney.financial.modality);

  const setScreening = (key: ScreeningKey, value: string, label: string) => {
    updateActiveJourney(
      (prev) => ({
        ...prev,
        financial: {
          ...prev.financial,
          answers: { ...prev.financial.answers, [`${CAPITAL_ANSWER_PREFIX}${key}`]: value },
        },
      }),
      `Capitalização da obra: ${label}`
    );
  };

  const toggleInterest = (option: CapitalOption) => {
    const active = interestIds.includes(option.id);
    const next = active ? interestIds.filter((id) => id !== option.id) : [...interestIds, option.id];
    updateActiveJourney(
      (prev) => ({
        ...prev,
        financial: {
          ...prev.financial,
          answers: { ...prev.financial.answers, [CAPITAL_INTERESTS_KEY]: next.join(",") },
        },
      }),
      `${active ? "Removeu" : "Marcou"} interesse em capitalização: ${option.title}`
    );
  };

  const toggleCompare = (id: CapitalOptionId) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length < CAPITAL_COMPARE_MAX
          ? [...prev, id]
          : prev
    );
  };

  const compareOptions = CAPITAL_OPTIONS.filter((o) => compareIds.includes(o.id));
  const topMatches = recommendation.ordered.filter((o) => recommendation.matchIds.has(o.id)).slice(0, 3);
  const interestOptions = CAPITAL_OPTIONS.filter((o) => interestIds.includes(o.id));
  const summaryOptions = interestOptions.length > 0 ? interestOptions : topMatches;

  const whatsappUrl = buildWhatsAppUrl(
    undefined,
    `Olá, estou na jornada novo-lar e quero conversar sobre como capitalizar a minha obra.${
      summaryOptions.length ? ` Opções de interesse: ${summaryOptions.map((o) => o.title).join("; ")}.` : ""
    }`
  );

  return (
    <section aria-labelledby="cap-heading" className="space-y-5 border-t border-[var(--border-subtle)] pt-8">
      <div>
        <span className="text-xs font-medium text-[var(--ink-muted)]">
          Parte da Etapa 02: captar o capital da obra
        </span>
        <h2
          id="cap-heading"
          className="mt-1.5 text-xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-2xl"
        >
          Como capitalizar a sua obra
        </h2>
        <p className="mt-2 max-w-[66ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
          Aqui você entende, em linguagem simples, as formas de levantar o dinheiro para construir.
          É a parte financeira da jornada. Cada passo do novo-lar existe para educar você antes de
          decidir: primeiro o capital, depois projeto, aprovação, solo, estrutura e mão de obra.
        </p>
      </div>

      <div role="note" className="flex gap-2.5 rounded-lg bg-[var(--surface-subtle)] p-3.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
        <Info size={18} weight="light" className="mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-semibold">{CAPITAL_TOP_NOTICE}</p>
          <p className="mt-1.5">
            {CAPITAL_REFERENCE_NOTE} Última revisão dos números: {formatReviewDate(CAPITAL_REFERENCE_REVIEWED_AT)}.
          </p>
        </div>
      </div>

      {!hasModality && (
        <p role="status" className="rounded-lg border border-dashed border-[var(--border-strong)] p-3.5 text-xs text-[var(--ink-secondary)]">
          Escolha uma modalidade acima para salvar as suas respostas e as opções marcadas na sua
          ficha. Se ainda não sabe, a opção &quot;Preciso de Orientação Financeira&quot; serve.
        </p>
      )}

      {/* Triagem */}
      <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-4 sm:p-5">
        <div>
          <h3 className="text-sm font-bold text-[var(--ink-primary)]">
            5 perguntas rápidas para ordenar as opções
          </h3>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            Toque para responder. Todas as opções continuam visíveis, só mudam de ordem.{" "}
            {CAPITAL_PRIVACY_NOTE}{" "}
            <Link href="/privacidade" className="font-semibold underline underline-offset-2">
              Política de Privacidade
            </Link>
            .
          </p>
        </div>
        {CAPITAL_SCREENING.map((q) => (
          <fieldset key={q.key} className="space-y-1.5">
            <legend className="text-sm font-semibold text-[var(--ink-primary)]">{q.label}</legend>
            <div className="flex flex-wrap gap-2">
              {q.options.map((opt) => {
                const selected = screening[q.key] === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setScreening(q.key, opt.value, `${q.label} ${opt.label}`)}
                    className={`min-h-[44px] rounded-lg border px-4 py-2 text-xs font-semibold transition-colors ${
                      selected
                        ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                        : "border-[var(--border-strong)] bg-white text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      {recommendation.notices.length > 0 && (
        <ul className="space-y-1.5 text-xs font-semibold text-[var(--ink-secondary)]">
          {recommendation.notices.map((n) => (
            <li key={n} className="flex gap-2">
              <Info size={16} weight="light" className="mt-0.5 shrink-0" aria-hidden="true" />
              <span>{n}</span>
            </li>
          ))}
        </ul>
      )}

      {/* Barra do comparador */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-white p-3">
        <p className="text-xs text-[var(--ink-secondary)]">
          {screeningDone
            ? "Lista ordenada pelo seu perfil."
            : "Responda às perguntas para ordenar a lista pelo seu perfil."}{" "}
          Marque até {CAPITAL_COMPARE_MAX} cartões em &quot;Comparar&quot;.
        </p>
        <button
          type="button"
          disabled={compareIds.length < 2}
          onClick={() => setShowCompare(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--accent-primary)] px-4 text-xs font-semibold text-[var(--accent-primary)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Scales size={16} weight="light" aria-hidden="true" />
          Comparar ({compareIds.length})
        </button>
      </div>

      {showCompare && compareOptions.length >= 2 && (
        <CompareView options={compareOptions} onClose={() => setShowCompare(false)} />
      )}

      <div className="space-y-4">
        {recommendation.ordered.map((option) => (
          <OptionCard
            key={option.id}
            option={option}
            matches={recommendation.matchIds.has(option.id)}
            extraBadge={recommendation.extraBadges[option.id]}
            interested={interestIds.includes(option.id)}
            compared={compareIds.includes(option.id)}
            compareDisabled={compareIds.length >= CAPITAL_COMPARE_MAX}
            onToggleInterest={() => toggleInterest(option)}
            onToggleCompare={() => toggleCompare(option.id)}
          />
        ))}
      </div>

      {/* Resumo e próximos passos */}
      <div className="space-y-4 rounded-xl border border-[var(--border-strong)] bg-white p-4 sm:p-5">
        <h3 className="text-base font-bold text-[var(--ink-primary)]">
          Estas são as rotas que mais combinam com você
        </h3>
        {summaryOptions.length > 0 ? (
          <ul className="list-disc space-y-1 pl-5 text-sm text-[var(--ink-secondary)]">
            {summaryOptions.map((o) => (
              <li key={o.id}>{o.title}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--ink-secondary)]">
            Responda às perguntas ou marque &quot;Tenho interesse&quot; para ver o seu resumo aqui.
          </p>
        )}
        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            <WhatsappLogo size={18} weight="light" aria-hidden="true" />
            Falar com o time pelo WhatsApp
          </a>
        )}

        <div className="border-t border-[var(--border-subtle)] pt-4">
          <h4 className="text-sm font-bold text-[var(--ink-primary)]">
            O que vem depois de captar o capital
          </h4>
          <ol className="mt-3 space-y-2.5">
            {ROADMAP.map((item, index) => (
              <li key={item.title} className="flex gap-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--surface-subtle)] font-mono text-[11px] font-bold text-[var(--ink-primary)]">
                  {index + 1}
                </span>
                <span>
                  <strong className="text-[var(--ink-primary)]">{item.title}.</strong> {item.text}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-[var(--ink-muted)]">{CAPITAL_COMMISSION_NOTICE}</p>
    </section>
  );
}
