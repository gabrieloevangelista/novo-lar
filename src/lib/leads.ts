import type { ClientJourneyRecord, PurchaseInterest } from "@/types/platform";

export type LeadScoreTier = "quente" | "morno" | "aquecimento" | "frio";

export interface LeadScoreResult {
  score: number; // 0 a 100
  tier: LeadScoreTier;
  label: string;
  badgeClass: string;
  barClass: string;
}

/**
 * Calcula pontuação de qualificação do lead (0 a 100 pontos) conforme
 * completude da jornada, profissão, renda, terreno, projeto e agendamento.
 */
export function computeLeadScore(journey: ClientJourneyRecord): LeadScoreResult {
  let pts = 0;

  // Etapa 01 — Identificação e perfil (até 30 pts)
  if (journey.client.fullName?.trim().length >= 3) pts += 5;
  if ((journey.client.document || "").replace(/\D/g, "").length >= 11) pts += 5;
  if (journey.client.email?.includes("@")) pts += 4;
  if ((journey.client.whatsapp || "").replace(/\D/g, "").length >= 10) pts += 5;
  if (journey.client.profession?.trim()) pts += 4;
  if (journey.client.familyIncome?.trim()) pts += 4;
  if (journey.client.constructionPurpose) pts += 3;

  // Etapa 02 — Estrutura financeira (até 18 pts)
  if (journey.financial.modality) pts += 12;
  if (
    journey.financial.approximateAmount ||
    Object.keys(journey.financial.answers || {}).length > 0
  ) {
    pts += 6;
  }

  // Etapa 03 — Terreno (até 16 pts)
  if (journey.land.ownershipStatus) pts += 10;
  if (
    journey.land.city ||
    journey.land.preferredRegion ||
    journey.land.favoriteDevelopmentIds.length > 0 ||
    journey.land.viewedDevelopmentIds.length > 0
  ) {
    pts += 6;
  }

  // Etapa 04 — Arquitetura / Projetos (até 12 pts)
  if (journey.projects.hasProject !== null) pts += 6;
  if (
    journey.projects.files.length > 0 ||
    journey.projects.requestedTechnicalPartnerIds.length > 0
  ) {
    pts += 6;
  }

  // Etapas 05 a 08 — Entrada, Cronograma, Mídia e Agendamento (até 16 pts)
  if (
    journey.downPayment.method ||
    journey.downPayment.percentage ||
    journey.downPayment.approximateAmount
  ) {
    pts += 5;
  }
  if (journey.schedulePlan.desiredStartDate || journey.schedulePlan.constructionDuration) {
    pts += 4;
  }
  if (journey.landMedia.length > 0) pts += 3;
  if (journey.appointments.length > 0) pts += 4;

  // Envio formal da jornada (8 pts)
  if (journey.submittedAt) pts += 8;

  const score = Math.min(100, Math.max(0, pts));

  if (score >= 75) {
    return {
      score,
      tier: "quente",
      label: "Quente",
      badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-800",
      barClass: "bg-emerald-500",
    };
  }
  if (score >= 50) {
    return {
      score,
      tier: "morno",
      label: "Morno",
      badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
      barClass: "bg-amber-400",
    };
  }
  if (score >= 25) {
    return {
      score,
      tier: "aquecimento",
      label: "Aquecimento",
      badgeClass: "border-orange-200 bg-orange-50 text-orange-800",
      barClass: "bg-orange-500",
    };
  }
  return {
    score,
    tier: "frio",
    label: "Frio",
    badgeClass: "border-red-200 bg-red-50 text-red-700",
    barClass: "bg-red-500",
  };
}

export type ClientIdentity = Pick<
  ClientJourneyRecord["client"],
  "document" | "email" | "whatsapp"
>;

function digits(value: string | undefined): string {
  return (value || "").replace(/\D/g, "");
}

/** Chaves que identificam a mesma pessoa: CPF/CNPJ, e-mail e telefone. */
export function leadKeys(client: ClientIdentity): string[] {
  const keys: string[] = [];
  const doc = digits(client.document);
  if (doc.length >= 11) keys.push(`doc:${doc}`);
  const email = (client.email || "").trim().toLowerCase();
  if (email.includes("@")) keys.push(`email:${email}`);
  const phone = digits(client.whatsapp);
  if (phone.length >= 10) keys.push(`tel:${phone.slice(-11)}`);
  return keys;
}

export function sameLead(a: ClientIdentity, b: ClientIdentity): boolean {
  const keysB = new Set(leadKeys(b));
  return leadKeys(a).some((key) => keysB.has(key));
}

/** Uma ficha só é considerada encerrada quando contratada ou explicitamente encerrada. */
export function isJourneyClosed(journey: ClientJourneyRecord): boolean {
  return (
    journey.contract.status === "contratado" ||
    journey.contract.status === "nao_contratado"
  );
}

/** Ficha em aberto: ainda em andamento, em avaliação, proposta ou negociação. */
export function isJourneyOpen(journey: ClientJourneyRecord): boolean {
  return !isJourneyClosed(journey);
}

/**
 * Busca se já existe uma ficha EM ABERTO para o mesmo cliente
 * (mesmo CPF/CNPJ, e-mail ou WhatsApp), ignorando a própria ficha atual.
 */
export function findOpenJourneyForClient(
  journeys: ClientJourneyRecord[],
  identity: ClientIdentity,
  excludeJourneyId?: string
): ClientJourneyRecord | null {
  if (leadKeys(identity).length === 0) return null;
  return (
    journeys.find(
      (j) =>
        j.id !== excludeJourneyId &&
        isJourneyOpen(j) &&
        sameLead(j.client, identity)
    ) || null
  );
}

function progressScore(journey: ClientJourneyRecord): number {
  return (
    (journey.contract.status === "contratado" ? 5000 : 0) +
    (journey.proposals.length > 0 ? 2000 : 0) +
    (journey.submittedAt ? 1000 : 0) +
    journey.currentStep * 10
  );
}

function isBetter(candidate: ClientJourneyRecord, current: ClientJourneyRecord) {
  const diff = progressScore(candidate) - progressScore(current);
  if (diff !== 0) return diff > 0;
  return candidate.updatedAt > current.updatedAt;
}

function uniqueById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      out.push(item);
    }
  }
  return out;
}

function mergeGroupIntoKeeper(
  keeper: ClientJourneyRecord,
  group: ClientJourneyRecord[]
): ClientJourneyRecord {
  if (group.length <= 1) return keeper;
  const others = group.filter((g) => g.id !== keeper.id);

  const mergedFiles = uniqueById([
    ...keeper.projects.files,
    ...others.flatMap((o) => o.projects.files),
  ]);
  const mergedMedia = uniqueById([
    ...keeper.landMedia,
    ...others.flatMap((o) => o.landMedia),
  ]);
  const mergedAppointments = uniqueById([
    ...keeper.appointments,
    ...others.flatMap((o) => o.appointments),
  ]);
  const mergedProposals = uniqueById([
    ...keeper.proposals,
    ...others.flatMap((o) => o.proposals),
  ]);
  const mergedLogs = uniqueById([
    ...keeper.activityLogs,
    ...others.flatMap((o) => o.activityLogs),
  ])
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 100);

  const viewedDevs = Array.from(
    new Set([
      ...keeper.land.viewedDevelopmentIds,
      ...others.flatMap((o) => o.land.viewedDevelopmentIds),
    ])
  );
  const favLots = Array.from(
    new Set([
      ...keeper.land.favoriteLotIds,
      ...others.flatMap((o) => o.land.favoriteLotIds),
    ])
  );
  const favDevs = Array.from(
    new Set([
      ...keeper.land.favoriteDevelopmentIds,
      ...others.flatMap((o) => o.land.favoriteDevelopmentIds),
    ])
  );

  return {
    ...keeper,
    client: {
      ...keeper.client,
      fullName: keeper.client.fullName || others.find((o) => o.client.fullName)?.client.fullName || "",
      email: keeper.client.email || others.find((o) => o.client.email)?.client.email || "",
      whatsapp: keeper.client.whatsapp || others.find((o) => o.client.whatsapp)?.client.whatsapp || "",
      document: keeper.client.document || others.find((o) => o.client.document)?.client.document || "",
      constructionPurpose:
        keeper.client.constructionPurpose ||
        others.find((o) => o.client.constructionPurpose)?.client.constructionPurpose ||
        "",
    },
    land: {
      ...keeper.land,
      viewedDevelopmentIds: viewedDevs,
      favoriteLotIds: favLots,
      favoriteDevelopmentIds: favDevs,
    },
    projects: {
      ...keeper.projects,
      files: mergedFiles,
    },
    landMedia: mergedMedia,
    appointments: mergedAppointments,
    proposals: mergedProposals,
    activityLogs: mergedLogs,
  };
}

/**
 * Agrupa jornadas da mesma pessoa em um único lead consolidado,
 * preservando arquivos, agendamentos, propostas e histórico sem duplicar linhas.
 */
export function dedupeJourneys(journeys: ClientJourneyRecord[]): {
  journeys: ClientJourneyRecord[];
  aliasMap: Map<string, string>;
} {
  const parent = journeys.map((_, idx) => idx);
  const find = (i: number): number => {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]];
      i = parent[i];
    }
    return i;
  };
  const union = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };

  const owner = new Map<string, number>();
  journeys.forEach((journey, idx) => {
    for (const key of leadKeys(journey.client)) {
      const existing = owner.get(key);
      if (existing === undefined) owner.set(key, idx);
      else union(existing, idx);
    }
  });

  const groups = new Map<number, ClientJourneyRecord[]>();
  const best = new Map<number, number>();
  journeys.forEach((journey, idx) => {
    const root = find(idx);
    const list = groups.get(root) || [];
    list.push(journey);
    groups.set(root, list);

    const current = best.get(root);
    if (current === undefined || isBetter(journey, journeys[current])) {
      best.set(root, idx);
    }
  });

  const aliasMap = new Map<string, string>();
  const mergedByKeeperId = new Map<string, ClientJourneyRecord>();

  journeys.forEach((journey, idx) => {
    const root = find(idx);
    const keeper = journeys[best.get(root)!];
    if (keeper.id !== journey.id) {
      aliasMap.set(journey.id, keeper.id);
    } else if (!mergedByKeeperId.has(keeper.id)) {
      mergedByKeeperId.set(
        keeper.id,
        mergeGroupIntoKeeper(keeper, groups.get(root) || [keeper])
      );
    }
  });

  const unique = journeys
    .filter((journey) => !aliasMap.has(journey.id))
    .map((journey) => mergedByKeeperId.get(journey.id) || journey);

  return { journeys: unique, aliasMap };
}

export interface GroupedInterestItem {
  primary: PurchaseInterest;
  duplicateIds: string[];
  requestCount: number;
}

export interface ClientInterestGroup {
  clientKey: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  latestAt: string;
  totalClicks: number;
  items: GroupedInterestItem[];
}

function interestClientKey(item: PurchaseInterest): string {
  const phone = digits(item.clientPhone);
  if (phone.length >= 10) return `tel:${phone.slice(-11)}`;
  const email = (item.clientEmail || "").trim().toLowerCase();
  if (email.includes("@")) return `email:${email}`;
  if (item.journeyId) return `journey:${item.journeyId}`;
  return `name:${(item.clientName || "visitante").trim().toLowerCase()}`;
}

/**
 * Agrupa interesses imobiliários por cliente e consolida cliques repetidos
 * no mesmo empreendimento/lote em uma única linha.
 */
export function groupInterestsByClient(
  interests: PurchaseInterest[]
): ClientInterestGroup[] {
  const sorted = [...interests].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );

  const clientMap = new Map<
    string,
    {
      clientName: string;
      clientPhone: string;
      clientEmail: string;
      latestAt: string;
      totalClicks: number;
      byDev: Map<string, GroupedInterestItem>;
    }
  >();

  for (const item of sorted) {
    const key = interestClientKey(item);
    let group = clientMap.get(key);
    if (!group) {
      group = {
        clientName: item.clientName || "Visitante da Jornada",
        clientPhone: item.clientPhone || "",
        clientEmail: item.clientEmail || "",
        latestAt: item.createdAt,
        totalClicks: 0,
        byDev: new Map(),
      };
      clientMap.set(key, group);
    }

    if (!group.clientName || group.clientName === "Visitante da Jornada") {
      group.clientName = item.clientName || group.clientName;
    }
    if (!group.clientPhone && item.clientPhone) group.clientPhone = item.clientPhone;
    if (!group.clientEmail && item.clientEmail) group.clientEmail = item.clientEmail;
    group.totalClicks += 1;

    const devKey = `${item.developmentId}::${item.lotId || "geral"}`;
    const existing = group.byDev.get(devKey);
    if (!existing) {
      group.byDev.set(devKey, {
        primary: item,
        duplicateIds: [item.id],
        requestCount: 1,
      });
    } else {
      existing.duplicateIds.push(item.id);
      existing.requestCount += 1;
    }
  }

  return Array.from(clientMap.entries()).map(([clientKey, g]) => ({
    clientKey,
    clientName: g.clientName,
    clientPhone: g.clientPhone,
    clientEmail: g.clientEmail,
    latestAt: g.latestAt,
    totalClicks: g.totalClicks,
    items: Array.from(g.byDev.values()),
  }));
}
