import {
  CAPITAL_OPTIONS,
  type CapitalOption,
  type CapitalOptionId,
  type ScreeningKey,
} from "@/data/capital-options";

export type ScreeningAnswers = Partial<Record<ScreeningKey, string>>;

export interface CapitalRecommendation {
  /** Todas as opções, ordenadas por aderência. Nunca esconde nenhuma. */
  ordered: CapitalOption[];
  /** Ids que recebem o selo "Combina com o seu perfil". */
  matchIds: Set<CapitalOptionId>;
  /** Selos extras por opção, calculados pela triagem. */
  extraBadges: Partial<Record<CapitalOptionId, string>>;
  /** Avisos curtos mostrados acima da lista. */
  notices: string[];
}

/**
 * Regras simples e fáceis de editar. Cada regra soma pontos às opções citadas.
 * A recomendação só reordena e marca; nunca remove opção.
 */
export function recommendCapital(answers: ScreeningAnswers): CapitalRecommendation {
  const score: Partial<Record<CapitalOptionId, number>> = {};
  const extraBadges: Partial<Record<CapitalOptionId, string>> = {};
  const notices: string[] = [];
  const add = (ids: CapitalOptionId[]) => {
    for (const id of ids) score[id] = (score[id] ?? 0) + 1;
  };

  const hasFgts = answers.fgts === "sim";

  if (answers.terreno === "quitado") {
    add(["financiamento-construcao", "cooperativas"]);
    if (hasFgts) add(["pro-cotista"]);
  }

  if (hasFgts && answers.imovel === "nao") {
    add(["fgts-entrada", "pro-cotista"]);
    notices.push("O FGTS ajuda na entrada e no financiamento, mas não compra material de construção diretamente.");
  }

  if (answers.imovel === "sim") {
    add(["home-equity"]);
    notices.push("Home equity usa o seu imóvel como garantia. Se não pagar, você pode perdê-lo.");
  }

  if (answers.pressa === "agora") {
    add(["carta-contemplada", "financiamento-construcao", "home-equity"]);
    extraBadges.consorcio = "Exige esperar a contemplação";
  }

  if (answers.pressa === "esperar") {
    add(["consorcio"]);
  }

  if (answers.valor === "acima1000") {
    add(["financiamento-construcao", "consorcio", "carta-contemplada"]);
    notices.push("Para valores acima de 1 milhão, os limites variam por banco e administradora.");
  }

  const ordered = CAPITAL_OPTIONS.map((option, index) => ({ option, index })).sort(
    (a, b) =>
      (score[b.option.id] ?? 0) - (score[a.option.id] ?? 0) || a.index - b.index
  ).map((entry) => entry.option);

  const matchIds = new Set<CapitalOptionId>(
    CAPITAL_OPTIONS.filter((o) => (score[o.id] ?? 0) > 0).map((o) => o.id)
  );

  return { ordered, matchIds, extraBadges, notices };
}

export const CAPITAL_ANSWER_PREFIX = "cap_";
export const CAPITAL_INTERESTS_KEY = "cap_interesses";

export function parseInterestIds(raw: unknown): CapitalOptionId[] {
  if (typeof raw !== "string" || !raw) return [];
  const valid = new Set<string>(CAPITAL_OPTIONS.map((o) => o.id));
  return raw.split(",").filter((id): id is CapitalOptionId => valid.has(id));
}
