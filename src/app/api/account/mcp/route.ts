import { NextRequest, NextResponse } from "next/server";
import { getClientBySessionToken, SESSION_COOKIE_NAME } from "@/lib/clientAuth";
import { createAccessToken, hasAccessToken } from "@/lib/mcp/accountDb";
import { guardMutation } from "@/lib/apiGuards";

export const dynamic = "force-dynamic";

const getUser = (request: NextRequest) =>
  getClientBySessionToken(request.cookies.get(SESSION_COOKIE_NAME)?.value);

const unauthorized = () => NextResponse.json({ ok: false, error: "Entre na sua conta." }, { status: 401 });

export async function GET(request: NextRequest) {
  const user = await getUser(request);
  if (!user) return unauthorized();
  return NextResponse.json({ ok: true, hasLink: await hasAccessToken(user.id) });
}

export async function POST(request: NextRequest) {
  const blocked = guardMutation(request, "mcp-link", {
    maxAttempts: 10,
    windowMs: 15 * 60_000,
    blockDurationMs: 15 * 60_000,
  });
  if (blocked) return blocked;
  const user = await getUser(request);
  if (!user) return unauthorized();
  const token = await createAccessToken(user.id);
  return NextResponse.json({ ok: true, url: `${request.nextUrl.origin}/api/mcp/${token}` });
}
