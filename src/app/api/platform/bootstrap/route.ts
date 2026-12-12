import { NextRequest, NextResponse } from "next/server";
import { getSql, isDatabaseConfigured, toUuid } from "@/lib/db";
import { loadPlatformSnapshot } from "@/lib/neonRepository";
import { getAdminFromRequest } from "@/lib/adminAuth";
import { getOwnedJourneyIds } from "@/lib/journeyOwnership";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const sql = getSql();
  if (!sql || !isDatabaseConfigured()) {
    return NextResponse.json({ databaseMode: false });
  }

  try {
    const data = await loadPlatformSnapshot(sql);
    const isAdmin = Boolean(getAdminFromRequest(request));

    // Visitante comum recebe o catálogo e apenas as fichas que são dele.
    // A base completa de clientes só sai do servidor para a sessão administrativa.
    if (!isAdmin) {
      const owned = new Set(getOwnedJourneyIds(request));
      data.journeys = data.journeys.filter((j) => owned.has(toUuid(j.id)));
      data.purchaseInterests = data.purchaseInterests.filter((i) =>
        owned.has(toUuid(i.journeyId))
      );
    }

    return NextResponse.json(
      { databaseMode: true, isAdmin, data },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("[Neon bootstrap error]", error instanceof Error ? error.message : "erro");
    return NextResponse.json(
      {
        databaseMode: false,
        error: "Não foi possível carregar os dados do Neon.",
      },
      { status: 500 }
    );
  }
}
