import { JOURNEY_STEPS_META, type ClientJourneyRecord } from "@/types/platform";

type Params = Record<string, string | number | undefined>;

/**
 * Eventos da jornada para o Google Analytics.
 * Só envia quando o gtag existe, ou seja, depois do aceite de cookies e fora das páginas privadas.
 * Nunca incluir dado pessoal (nome, telefone, e-mail, documento, protocolo, profissão, renda)
 * nem texto livre digitado pelo cliente.
 */
export function track(name: string, params: Params = {}, attempts = 5) {
  if (typeof window === "undefined") return;
  const { gtag } = window as Window & { gtag?: (...args: unknown[]) => void };
  if (gtag) return gtag("event", name, params);
  // Quem chega direto pelo anúncio pode agir antes de o script do Google carregar
  if (attempts > 0) window.setTimeout(() => track(name, params, attempts - 1), 1000);
}

/** Retrato da ficha, sem identificar a pessoa, para segmentar funil e campanhas. */
export function journeyParams(journey: ClientJourneyRecord, step = journey.currentStep): Params {
  const { client, financial, land, projects, downPayment, schedulePlan } = journey;
  return {
    etapa: step,
    etapa_nome: JOURNEY_STEPS_META.find((s) => s.number === step)?.shortTitle,
    finalidade: client.constructionPurpose || undefined,
    modalidade: financial.modality || undefined,
    situacao_terreno: land.ownershipStatus || undefined,
    estado: land.state || undefined,
    padrao_terreno: land.landStandard || undefined,
    tem_projeto: projects.hasProject === null ? undefined : projects.hasProject ? "sim" : "nao",
    forma_entrada: downPayment.method || undefined,
    prazo_obra: schedulePlan.constructionDuration || undefined,
    valor_pretendido: financial.approximateAmount || undefined,
    orcamento_terreno: land.maxBudget || undefined,
    area_terreno: land.totalAreaM2 || land.minAreaM2 || undefined,
    percentual_entrada: downPayment.percentage || undefined,
    currency: "BRL",
  };
}
