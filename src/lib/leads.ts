import type { ClientJourneyRecord } from "@/types/platform";

type ClientIdentity = Pick<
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

/**
 * Agrupa jornadas da mesma pessoa em um único lead.
 * Mantém a jornada mais avançada e devolve um mapa de ids descartados para o id mantido.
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

  const best = new Map<number, number>();
  journeys.forEach((journey, idx) => {
    const root = find(idx);
    const current = best.get(root);
    if (current === undefined || isBetter(journey, journeys[current])) {
      best.set(root, idx);
    }
  });

  const aliasMap = new Map<string, string>();
  journeys.forEach((journey, idx) => {
    const keeper = journeys[best.get(find(idx))!];
    if (keeper.id !== journey.id) aliasMap.set(journey.id, keeper.id);
  });

  const unique = journeys.filter((journey) => !aliasMap.has(journey.id));
  return { journeys: unique, aliasMap };
}
