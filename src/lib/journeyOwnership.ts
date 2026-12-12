import type { NextRequest, NextResponse } from "next/server";
import { signPayload, verifyPayload } from "@/lib/signedCookies";

/**
 * Cada navegador só acessa as fichas que ele mesmo criou ou retomou com protocolo + contato.
 * A lista fica num cookie HttpOnly assinado no servidor (o navegador não consegue forjar).
 */
export const JOURNEY_COOKIE_NAME = "novolar_journeys";
const MAX_OWNED = 20;
const MAX_AGE_DAYS = 180;

export function getOwnedJourneyIds(req: NextRequest): string[] {
  const ids = verifyPayload<string[]>("journeys", req.cookies.get(JOURNEY_COOKIE_NAME)?.value);
  return Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : [];
}

export function attachOwnedJourney(res: NextResponse, req: NextRequest, journeyId: string): void {
  const current = getOwnedJourneyIds(req).filter((id) => id !== journeyId);
  const next = [journeyId, ...current].slice(0, MAX_OWNED);
  const token = signPayload("journeys", next);
  if (!token) return;
  res.cookies.set(JOURNEY_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_DAYS * 24 * 3600,
  });
}

export function detachOwnedJourney(res: NextResponse, req: NextRequest, journeyId: string): void {
  const next = getOwnedJourneyIds(req).filter((id) => id !== journeyId);
  const token = signPayload("journeys", next);
  if (!token) return;
  res.cookies.set(JOURNEY_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_DAYS * 24 * 3600,
  });
}

function digits(value: string | undefined | null): string {
  return (value || "").replace(/\D/g, "");
}

function norm(value: string | undefined | null): string {
  return (value || "").trim().toLowerCase();
}

/** Contato confere quando é o e-mail exato ou o WhatsApp (mínimo 8 dígitos finais). */
export function contactMatches(
  contact: string,
  client: { email?: string; whatsapp?: string }
): boolean {
  const c = contact.trim();
  if (!c) return false;
  if (c.includes("@")) return norm(c) === norm(client.email) && norm(client.email) !== "";
  const d = digits(c);
  const w = digits(client.whatsapp);
  return d.length >= 8 && w.length >= 8 && w.endsWith(d.slice(-Math.min(d.length, w.length)));
}

/**
 * Migração de quem já tinha ficha antes do cookie existir: a ficha salva no navegador
 * só é reconhecida quando nome, e-mail e WhatsApp batem exatamente com o banco.
 */
export function legacyClaimMatches(
  stored: { fullName?: string; email?: string; whatsapp?: string },
  incoming: { fullName?: string; email?: string; whatsapp?: string }
): boolean {
  const hasContact = norm(stored.email) !== "" || digits(stored.whatsapp) !== "";
  return (
    hasContact &&
    norm(stored.fullName) === norm(incoming.fullName) &&
    norm(stored.email) === norm(incoming.email) &&
    digits(stored.whatsapp) === digits(incoming.whatsapp)
  );
}
