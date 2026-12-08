import type { NextRequest } from "next/server";

interface RateLimitBucket {
  count: number;
  resetAt: number;
  blockedUntil: number;
}

const globalForSecurity = globalThis as unknown as {
  __novolarRateLimits?: Map<string, RateLimitBucket>;
};

function getBuckets(): Map<string, RateLimitBucket> {
  if (!globalForSecurity.__novolarRateLimits) {
    globalForSecurity.__novolarRateLimits = new Map();
  }
  return globalForSecurity.__novolarRateLimits;
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local-client";
}

/**
 * Rate limiting com janela deslizante e bloqueio temporário (cooldown) contra força bruta e bots.
 */
export function checkRateLimit(
  key: string,
  options: { maxAttempts: number; windowMs: number; blockDurationMs: number }
): { allowed: true; remaining: number } | { allowed: false; retryAfterSeconds: number } {
  const buckets = getBuckets();
  const now = Date.now();
  const existing = buckets.get(key);

  if (existing && existing.blockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.blockedUntil - now) / 1000)),
    };
  }

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, {
      count: 1,
      resetAt: now + options.windowMs,
      blockedUntil: 0,
    });
    return { allowed: true, remaining: options.maxAttempts - 1 };
  }

  existing.count += 1;
  if (existing.count > options.maxAttempts) {
    existing.blockedUntil = now + options.blockDurationMs;
    buckets.set(key, existing);
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil(options.blockDurationMs / 1000)),
    };
  }

  buckets.set(key, existing);
  return { allowed: true, remaining: Math.max(0, options.maxAttempts - existing.count) };
}

export function resetRateLimit(key: string): void {
  getBuckets().delete(key);
}

/**
 * Valida proteção anti-CSRF por Same-Origin em requisições mutantes (POST/PATCH/DELETE).
 */
export function isSameOriginRequest(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return true; // Requests sem header Origin (ex: server-to-server ou curl controlado)
  try {
    const originHost = new URL(origin).host;
    const reqHost = req.headers.get("host") || req.nextUrl.host;
    return originHost === reqHost;
  } catch {
    return false;
  }
}

/**
 * Detecta preenchimento automatizado por robôs via campo honeypot invisível.
 */
export function isBotHoneypotTriggered(websiteField?: unknown): boolean {
  return typeof websiteField === "string" && websiteField.trim().length > 0;
}

/**
 * Política de senha forte: mínimo 8 caracteres, ao menos 1 letra e 1 número.
 */
export function validateStrongPassword(password: string): string | null {
  if (password.length < 8) {
    return "A senha deve ter pelo menos 8 caracteres.";
  }
  if (password.length > 128) {
    return "A senha deve ter no máximo 128 caracteres.";
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return "Use uma senha mais forte combinando letras e números.";
  }
  return null;
}
