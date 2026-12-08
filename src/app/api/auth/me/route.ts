import { NextRequest, NextResponse } from "next/server";
import { getClientBySessionToken, SESSION_COOKIE_NAME } from "@/lib/clientAuth";

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const user = await getClientBySessionToken(token);
    return NextResponse.json({ user }, { status: 200 });
  } catch {
    return NextResponse.json({ user: null }, { status: 200 });
  }
}
