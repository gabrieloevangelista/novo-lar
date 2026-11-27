import { NextResponse } from "next/server";
import { getSql, isDatabaseConfigured } from "@/lib/db";
import { loadPlatformSnapshot } from "@/lib/neonRepository";

export const dynamic = "force-dynamic";

export async function GET() {
  const sql = getSql();
  if (!sql || !isDatabaseConfigured()) {
    return NextResponse.json({ databaseMode: false });
  }

  try {
    const data = await loadPlatformSnapshot(sql);
    return NextResponse.json({ databaseMode: true, data });
  } catch (error) {
    console.error("[Neon bootstrap error]", error);
    return NextResponse.json(
      {
        databaseMode: false,
        error: "Não foi possível carregar os dados do Neon.",
      },
      { status: 500 }
    );
  }
}
