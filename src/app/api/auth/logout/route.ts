import { NextRequest, NextResponse } from "next/server";
import {
  clearSessionCookie,
  revokeSessionToken,
  SESSION_COOKIE_NAME,
} from "@/lib/clientAuth";

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    await revokeSessionToken(token);
    const res = NextResponse.json({ ok: true }, { status: 200 });
    clearSessionCookie(res);
    return res;
  } catch {
    const res = NextResponse.json({ ok: true }, { status: 200 });
    clearSessionCookie(res);
    return res;
  }
}
