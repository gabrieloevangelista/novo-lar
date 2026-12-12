import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import { getBookedTimesDb } from "@/lib/neonRepository";
import { checkRateLimit, getClientIp } from "@/lib/security";

export const dynamic = "force-dynamic";

/** Horários já reservados numa data. Devolve só os horários, nunca quem reservou. */
export async function GET(request: NextRequest) {
  const date = request.nextUrl.searchParams.get("date") || "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ times: [] }, { status: 400 });
  }
  const rl = checkRateLimit(`booked-times:${getClientIp(request)}`, {
    maxAttempts: 60,
    windowMs: 60_000,
    blockDurationMs: 60_000,
  });
  if (!rl.allowed) return NextResponse.json({ times: [] }, { status: 429 });

  const sql = getSql();
  if (!sql) return NextResponse.json({ times: [] });
  try {
    const times = await getBookedTimesDb(sql, date);
    return NextResponse.json({ times }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ times: [] }, { status: 500 });
  }
}
