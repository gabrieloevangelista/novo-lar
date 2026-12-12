import { NextResponse, type NextRequest } from "next/server";
import { checkRateLimit, getClientIp, isSameOriginRequest } from "@/lib/security";

/** Bloqueia chamadas de outros sites e excesso de requisições antes de qualquer gravação. */
export function guardMutation(
  req: NextRequest,
  bucket: string,
  limits = { maxAttempts: 120, windowMs: 60_000, blockDurationMs: 5 * 60_000 }
): NextResponse | null {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json({ ok: false, error: "Origem não permitida." }, { status: 403 });
  }
  const rl = checkRateLimit(`${bucket}:${getClientIp(req)}`, limits);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Muitas requisições. Tente novamente em instantes." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }
  const length = Number(req.headers.get("content-length") || 0);
  if (length > 12 * 1024 * 1024) {
    return NextResponse.json({ ok: false, error: "Conteúdo muito grande." }, { status: 413 });
  }
  return null;
}

export function forbidden(message = "Acesso não autorizado.") {
  return NextResponse.json({ ok: false, error: message }, { status: 403 });
}
