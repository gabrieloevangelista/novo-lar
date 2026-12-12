import { NextRequest, NextResponse } from "next/server";
import { getSql } from "@/lib/db";
import {
  deleteDevelopmentDb,
  deleteFinancialConsultantDb,
  deleteLotDb,
  deleteRealEstatePartnerDb,
  deleteRegionDb,
  deleteTechnicalPartnerDb,
  upsertDevelopmentDb,
  upsertFinancialConsultantDb,
  upsertLotDb,
  upsertRealEstatePartnerDb,
  upsertRegionDb,
  upsertTechnicalPartnerDb,
} from "@/lib/neonRepository";
import type {
  Development,
  FinancialConsultant,
  Lot,
  RealEstatePartner,
  Region,
  TechnicalPartner,
} from "@/types/platform";
import { getAdminFromRequest } from "@/lib/adminAuth";
import { forbidden, guardMutation } from "@/lib/apiGuards";

/** Catálogo (loteamentos, lotes, parceiros) só é alterado pela sessão administrativa. */
function requireAdmin(request: NextRequest) {
  const blocked = guardMutation(request, "catalog");
  if (blocked) return blocked;
  if (!getAdminFromRequest(request)) return forbidden();
  return null;
}

type CatalogAction =
  | { entity: "region"; payload: Region }
  | { entity: "development"; payload: Development }
  | { entity: "lot"; payload: Lot }
  | { entity: "realEstatePartner"; payload: RealEstatePartner }
  | { entity: "financialConsultant"; payload: FinancialConsultant }
  | { entity: "technicalPartner"; payload: TechnicalPartner };

export async function POST(request: NextRequest) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ ok: false, skipped: true });
  }

  try {
    const body = (await request.json()) as CatalogAction;
    switch (body.entity) {
      case "region":
        await upsertRegionDb(sql, body.payload);
        break;
      case "development":
        await upsertDevelopmentDb(sql, body.payload);
        break;
      case "lot":
        await upsertLotDb(sql, body.payload);
        break;
      case "realEstatePartner":
        await upsertRealEstatePartnerDb(sql, body.payload);
        break;
      case "financialConsultant":
        await upsertFinancialConsultantDb(sql, body.payload);
        break;
      case "technicalPartner":
        await upsertTechnicalPartnerDb(sql, body.payload);
        break;
      default:
        return NextResponse.json({ ok: false, error: "Entidade inválida." }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[Neon catalog POST error]", error instanceof Error ? error.message : "erro");
    return NextResponse.json(
      { ok: false, error: "Erro ao salvar item de catálogo no Neon." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const denied = requireAdmin(request);
  if (denied) return denied;
  const sql = getSql();
  if (!sql) {
    return NextResponse.json({ ok: false, skipped: true });
  }

  try {
    const body = (await request.json()) as { entity?: string; id?: string };
    if (!body.entity || !body.id) {
      return NextResponse.json({ ok: false, error: "Parâmetros inválidos." }, { status: 400 });
    }

    switch (body.entity) {
      case "region":
        await deleteRegionDb(sql, body.id);
        break;
      case "development":
        await deleteDevelopmentDb(sql, body.id);
        break;
      case "lot":
        await deleteLotDb(sql, body.id);
        break;
      case "realEstatePartner":
        await deleteRealEstatePartnerDb(sql, body.id);
        break;
      case "financialConsultant":
        await deleteFinancialConsultantDb(sql, body.id);
        break;
      case "technicalPartner":
        await deleteTechnicalPartnerDb(sql, body.id);
        break;
      default:
        return NextResponse.json({ ok: false, error: "Entidade inválida." }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[Neon catalog DELETE error]", error instanceof Error ? error.message : "erro");
    return NextResponse.json(
      { ok: false, error: "Erro ao excluir item de catálogo no Neon." },
      { status: 500 }
    );
  }
}
