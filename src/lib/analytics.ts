/**
 * Eventos da jornada para o Google Analytics.
 * Só envia quando o gtag existe, ou seja, depois do aceite de cookies e fora das páginas privadas.
 * Nunca incluir dado pessoal (nome, telefone, e-mail, documento, protocolo).
 */
export function track(name: string, params: Record<string, string | number | undefined> = {}) {
  if (typeof window === "undefined") return;
  (window as Window & { gtag?: (...args: unknown[]) => void }).gtag?.("event", name, params);
}
