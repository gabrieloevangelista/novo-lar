import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import {
  savePurchaseInterestDb,
  updatePurchaseInterestStatusDb,
} from "@/lib/neonRepository";
import type { InterestPipelineStatus, PurchaseInterest } from "@/types/platform";

export async function POST(request: NextRequest) {
  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ ok: false, skipped: true });
  }

  try {
    const body = (await request.json()) as { interest?: PurchaseInterest };
    if (!body.interest?.id) {
      return NextResponse.json({ ok: false, error: "Interesse inválido." }, { status: 400 });
    }
    await savePurchaseInterestDb(sql, body.interest);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[Neon interests POST error]", error);
    return NextResponse.json(
      { ok: false, error: "Erro ao registrar interesse no Neon." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ ok: false, skipped: true });
  }

  try {
    const body = (await request.json()) as {
      interestId?: string;
      status?: InterestPipelineStatus;
      partnerId?: string;
      notes?: string;
    };
    if (!body.interestId || !body.status) {
      return NextResponse.json({ ok: false, error: "Dados inválidos." }, { status: 400 });
    }
    await updatePurchaseInterestStatusDb(sql, {
      interestId: body.interestId,
      status: body.status,
      partnerId: body.partnerId,
      notes: body.notes,
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[Neon interests PATCH error]", error);
    return NextResponse.json(
      { ok: false, error: "Erro ao atualizar status no Neon." },
      { status: 500 }
    );
  }
}
