import { keepConsentProof } from "@/lib/retention";
import type { NeonQueryFunction } from "@neondatabase/serverless";
import type {
  ActivityLog,
  AppointmentRecord,
  ClientJourneyRecord,
  CommercialStatus,
  ContractStatus,
  Development,
  DevelopmentType,
  DownPaymentMethod,
  FinancialConsultant,
  FinancialModality,
  FinancialStatus,
  InterestPipelineStatus,
  InterestType,
  LandOwnershipStatus,
  Lot,
  LotAvailability,
  ProposalRecord,
  ProposalStatus,
  PurchaseInterest,
  RealEstatePartner,
  Region,
  TechnicalEvalStatus,
  TechnicalPartner,
  UploadedFileRecord,
} from "@/types/platform";
import {
  INITIAL_DEVELOPMENTS,
  INITIAL_FINANCIAL_CONSULTANTS,
  INITIAL_LOTS,
  INITIAL_REAL_ESTATE_PARTNERS,
  INITIAL_REGIONS,
  INITIAL_TECHNICAL_PARTNERS,
} from "@/lib/seedData";
import { toUuid } from "@/lib/db";
import { RETIRED_DEVELOPMENT_SLUGS } from "@/lib/alphavilleCatalog";
import { getDevelopmentCover } from "@/lib/developmentCovers";

type SqlClient = NeonQueryFunction<false, false>;

function num(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const parsed = Number(val);
  return Number.isFinite(parsed) ? parsed : null;
}

function iso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Date) return val.toISOString();
  return String(val);
}

function dateStr(val: unknown): string {
  if (!val) return "";
  if (val instanceof Date) return val.toISOString().slice(0, 10);
  return String(val).slice(0, 10);
}

export async function upsertRegionDb(sql: SqlClient, region: Region) {
  const id = toUuid(region.id);
  await sql`
    insert into public.regions (id, slug, name, description, cities, is_priority, display_order, active)
    values (
      ${id}::uuid,
      ${region.slug},
      ${region.name},
      ${region.description || ""},
      ${region.cities || []}::text[],
      ${Boolean(region.isPriority)},
      ${region.displayOrder ?? 0},
      ${Boolean(region.active)}
    )
    on conflict (slug) do update set
      name = excluded.name,
      description = excluded.description,
      cities = excluded.cities,
      is_priority = excluded.is_priority,
      display_order = excluded.display_order,
      active = excluded.active
  `;
}

export async function deleteRegionDb(sql: SqlClient, regionId: string) {
  const id = toUuid(regionId);
  await sql`delete from public.regions where id = ${id}::uuid`;
}

export async function upsertRealEstatePartnerDb(sql: SqlClient, partner: RealEstatePartner) {
  const id = toUuid(partner.id);
  await sql`
    insert into public.real_estate_partners (
      id, name, company, partner_type, logo_or_photo_url, phone, whatsapp, email, served_regions, active
    )
    values (
      ${id}::uuid,
      ${partner.name},
      ${partner.company || ""},
      ${partner.partnerType},
      ${partner.logoOrPhotoUrl || null},
      ${partner.phone || ""},
      ${partner.whatsapp || ""},
      ${partner.email || ""},
      ${partner.servedRegions || []}::text[],
      ${Boolean(partner.active)}
    )
    on conflict (id) do update set
      name = excluded.name,
      company = excluded.company,
      partner_type = excluded.partner_type,
      logo_or_photo_url = excluded.logo_or_photo_url,
      phone = excluded.phone,
      whatsapp = excluded.whatsapp,
      email = excluded.email,
      served_regions = excluded.served_regions,
      active = excluded.active
  `;
}

export async function deleteRealEstatePartnerDb(sql: SqlClient, partnerId: string) {
  const id = toUuid(partnerId);
  await sql`delete from public.real_estate_partners where id = ${id}::uuid`;
}

export async function upsertFinancialConsultantDb(sql: SqlClient, c: FinancialConsultant) {
  const id = toUuid(c.id);
  await sql`
    insert into public.financial_consultants (
      id, name, company, specialty, bio, photo_url, whatsapp, contact_link, active
    )
    values (
      ${id}::uuid,
      ${c.name},
      ${c.company || ""},
      ${c.specialty},
      ${c.bio || ""},
      ${c.photoUrl || null},
      ${c.whatsapp || ""},
      ${c.contactLink || ""},
      ${Boolean(c.active)}
    )
    on conflict (id) do update set
      name = excluded.name,
      company = excluded.company,
      specialty = excluded.specialty,
      bio = excluded.bio,
      photo_url = excluded.photo_url,
      whatsapp = excluded.whatsapp,
      contact_link = excluded.contact_link,
      active = excluded.active
  `;
}

export async function deleteFinancialConsultantDb(sql: SqlClient, consultantId: string) {
  const id = toUuid(consultantId);
  await sql`delete from public.financial_consultants where id = ${id}::uuid`;
}

export async function upsertTechnicalPartnerDb(sql: SqlClient, p: TechnicalPartner) {
  const id = toUuid(p.id);
  await sql`
    insert into public.technical_partners (
      id, name, specialty, presentation, portfolio_url, photo_or_logo_url, whatsapp, contact_link, active
    )
    values (
      ${id}::uuid,
      ${p.name},
      ${p.specialty},
      ${p.presentation || ""},
      ${p.portfolioUrl || ""},
      ${p.photoOrLogoUrl || null},
      ${p.whatsapp || ""},
      ${p.contactLink || ""},
      ${Boolean(p.active)}
    )
    on conflict (id) do update set
      name = excluded.name,
      specialty = excluded.specialty,
      presentation = excluded.presentation,
      portfolio_url = excluded.portfolio_url,
      photo_or_logo_url = excluded.photo_or_logo_url,
      whatsapp = excluded.whatsapp,
      contact_link = excluded.contact_link,
      active = excluded.active
  `;
}

export async function deleteTechnicalPartnerDb(sql: SqlClient, partnerId: string) {
  const id = toUuid(partnerId);
  await sql`delete from public.technical_partners where id = ${id}::uuid`;
}

export async function upsertDevelopmentDb(sql: SqlClient, dev: Development) {
  const id = toUuid(dev.id);
  const regionId = dev.regionId ? toUuid(dev.regionId) : null;
  const partnerId = dev.partnerId ? toUuid(dev.partnerId) : null;
  await sql`
    insert into public.developments (
      id, slug, name, description, region_id, city, state, address,
      latitude, longitude, distance_from_sp_km, highway_access, developer_name,
      partner_id, commercial_contact_name, commercial_phone, commercial_whatsapp,
      website, development_type, land_standard, commercial_status, is_new,
      google_rating, google_reviews_count, google_maps_url, price_confirmed,
      starting_price, min_lot_area_m2, max_lot_area_m2, payment_conditions,
      payment_summary, infrastructure, reference_points, documentation_reference,
      institutional_presentation_url, masterplan_url, cover_image_url,
      gallery_images, video_urls, is_featured_launch, is_active, last_commercial_update
    )
    values (
      ${id}::uuid,
      ${dev.slug},
      ${dev.name},
      ${dev.description || ""},
      ${regionId}::uuid,
      ${dev.city},
      ${dev.state || "SP"},
      ${dev.address || ""},
      ${dev.latitude ?? null},
      ${dev.longitude ?? null},
      ${dev.distanceFromSpKm ?? null},
      ${dev.highwayAccess || []}::text[],
      ${dev.developerName || ""},
      ${partnerId}::uuid,
      ${dev.commercialContactName || ""},
      ${dev.commercialPhone || ""},
      ${dev.commercialWhatsapp || ""},
      ${dev.website || ""},
      ${dev.developmentType},
      ${dev.landStandard || null},
      ${dev.commercialStatus},
      ${Boolean(dev.isNew)},
      ${dev.googleRating ?? null},
      ${dev.googleReviewsCount ?? null},
      ${dev.googleMapsUrl || null},
      ${Boolean(dev.priceConfirmed)},
      ${dev.startingPrice ?? null},
      ${dev.minLotAreaM2 ?? null},
      ${dev.maxLotAreaM2 ?? null},
      ${dev.paymentConditions || []}::text[],
      ${dev.paymentSummary || ""},
      ${dev.infrastructure || []}::text[],
      ${dev.referencePoints || []}::text[],
      ${dev.documentationReference || ""},
      ${dev.institutionalPresentationUrl || null},
      ${dev.masterplanUrl || null},
      ${dev.coverImageUrl || null},
      ${dev.galleryImages || []}::text[],
      ${dev.videoUrls || []}::text[],
      ${Boolean(dev.isFeaturedLaunch)},
      ${Boolean(dev.isActive)},
      ${dev.lastCommercialUpdate || new Date().toISOString()}::timestamptz
    )
    on conflict (slug) do update set
      name = excluded.name,
      description = excluded.description,
      region_id = excluded.region_id,
      city = excluded.city,
      state = excluded.state,
      address = excluded.address,
      latitude = excluded.latitude,
      longitude = excluded.longitude,
      distance_from_sp_km = excluded.distance_from_sp_km,
      highway_access = excluded.highway_access,
      developer_name = excluded.developer_name,
      partner_id = excluded.partner_id,
      commercial_contact_name = excluded.commercial_contact_name,
      commercial_phone = excluded.commercial_phone,
      commercial_whatsapp = excluded.commercial_whatsapp,
      website = excluded.website,
      development_type = excluded.development_type,
      land_standard = excluded.land_standard,
      commercial_status = excluded.commercial_status,
      is_new = excluded.is_new,
      google_rating = excluded.google_rating,
      google_reviews_count = excluded.google_reviews_count,
      google_maps_url = excluded.google_maps_url,
      price_confirmed = excluded.price_confirmed,
      starting_price = excluded.starting_price,
      min_lot_area_m2 = excluded.min_lot_area_m2,
      max_lot_area_m2 = excluded.max_lot_area_m2,
      payment_conditions = excluded.payment_conditions,
      payment_summary = excluded.payment_summary,
      infrastructure = excluded.infrastructure,
      reference_points = excluded.reference_points,
      documentation_reference = excluded.documentation_reference,
      institutional_presentation_url = excluded.institutional_presentation_url,
      masterplan_url = excluded.masterplan_url,
      cover_image_url = excluded.cover_image_url,
      gallery_images = excluded.gallery_images,
      video_urls = excluded.video_urls,
      is_featured_launch = excluded.is_featured_launch,
      is_active = excluded.is_active,
      last_commercial_update = excluded.last_commercial_update
  `;
}

export async function deleteDevelopmentDb(sql: SqlClient, devId: string) {
  const id = toUuid(devId);
  await sql`delete from public.developments where id = ${id}::uuid`;
}

export async function upsertLotDb(sql: SqlClient, lot: Lot) {
  const id = toUuid(lot.id);
  const developmentId = toUuid(lot.developmentId);
  await sql`
    insert into public.lots (
      id, development_id, block, lot_number, area_m2, front_m, depth_m,
      topography, internal_location, price, down_payment, installment_summary,
      condo_fee, iptu_annual, availability, last_updated_at
    )
    values (
      ${id}::uuid,
      ${developmentId}::uuid,
      ${lot.block},
      ${lot.lotNumber},
      ${lot.areaM2},
      ${lot.frontM ?? null},
      ${lot.depthM ?? null},
      ${lot.topography || "A confirmar"},
      ${lot.internalLocation || ""},
      ${lot.price ?? null},
      ${lot.downPayment ?? null},
      ${lot.installmentSummary || ""},
      ${lot.condoFee ?? null},
      ${lot.iptuAnnual ?? null},
      ${lot.availability},
      ${lot.lastUpdatedAt || new Date().toISOString()}::timestamptz
    )
    on conflict (id) do update set
      development_id = excluded.development_id,
      block = excluded.block,
      lot_number = excluded.lot_number,
      area_m2 = excluded.area_m2,
      front_m = excluded.front_m,
      depth_m = excluded.depth_m,
      topography = excluded.topography,
      internal_location = excluded.internal_location,
      price = excluded.price,
      down_payment = excluded.down_payment,
      installment_summary = excluded.installment_summary,
      condo_fee = excluded.condo_fee,
      iptu_annual = excluded.iptu_annual,
      availability = excluded.availability,
      last_updated_at = excluded.last_updated_at
  `;
}

export async function deleteLotDb(sql: SqlClient, lotId: string) {
  const id = toUuid(lotId);
  await sql`delete from public.lots where id = ${id}::uuid`;
}

export async function seedDatabaseIfEmpty(sql: SqlClient) {
  const countRows = await sql`select count(*)::int as total from public.regions`;
  const total = Number(countRows[0]?.total ?? 0);
  if (total > 0) return;

  for (const reg of INITIAL_REGIONS) {
    await upsertRegionDb(sql, reg);
  }
  for (const partner of INITIAL_REAL_ESTATE_PARTNERS) {
    await upsertRealEstatePartnerDb(sql, partner);
  }
  for (const dev of INITIAL_DEVELOPMENTS) {
    await upsertDevelopmentDb(sql, dev);
  }
  for (const lot of INITIAL_LOTS) {
    await upsertLotDb(sql, lot);
  }
  for (const consultant of INITIAL_FINANCIAL_CONSULTANTS) {
    await upsertFinancialConsultantDb(sql, consultant);
  }
  for (const tech of INITIAL_TECHNICAL_PARTNERS) {
    await upsertTechnicalPartnerDb(sql, tech);
  }
}

// O catálogo inicial (seedData) cresceu depois que o banco de produção foi criado,
// e seedDatabaseIfEmpty só roda com o banco vazio. Esta rotina insere no banco os
// loteamentos (e regiões) do catálogo que ainda não existem lá, comparando por id e
// por slug. Não apaga registros; só desativa os da lista de retirados. Uma vez por instância.
// Uma promessa por instância: requisições simultâneas esperam a mesma sincronização
// em vez de seguir com o catálogo pela metade.
let catalogSync: Promise<void> | null = null;
export function syncMissingCatalogDb(sql: SqlClient): Promise<void> {
  if (!catalogSync) {
    catalogSync = runCatalogSync(sql).catch((err) => {
      catalogSync = null;
      console.error("[catalogo] falha ao sincronizar", err instanceof Error ? err.message : "erro");
    });
  }
  return catalogSync;
}

async function runCatalogSync(sql: SqlClient) {
  const regionRows = await sql`select id::text as id, slug from public.regions`;
  const regionIds = new Set(regionRows.map((r) => String(r.id)));
  // Região do catálogo -> id real no banco (a região pode existir com o mesmo slug e outro id).
  const regionIdBySlug = new Map(regionRows.map((r) => [String(r.slug), String(r.id)]));
  const regionDbId = new Map<string, string>();
  for (const reg of INITIAL_REGIONS) {
    const catalogUuid = toUuid(reg.id);
    if (regionIds.has(catalogUuid)) {
      regionDbId.set(reg.id, catalogUuid);
      continue;
    }
    const existing = regionIdBySlug.get(reg.slug);
    if (existing) {
      regionDbId.set(reg.id, existing);
      continue;
    }
    await upsertRegionDb(sql, reg);
    regionDbId.set(reg.id, catalogUuid);
  }

  // Terras de São José I e II eram um registro só; agora são dois (I e II), como no Google Maps.
  // Renomeia o antigo só se ainda estiver com o nome conjunto (não mexe em edição do admin).
  await sql`update public.developments set name = 'Terras de São José I'
    where slug = 'terras-de-sao-jose-itu' and name = 'Terras de São José I e II'`;

  // Loteamentos que não existem e saíram do catálogo: ficam inativos (fora do site),
  // sem apagar o registro. Hoje só o Alphaville Residencial 7.
  await sql`update public.developments set is_active = false
    where slug = any(${[...RETIRED_DEVELOPMENT_SLUGS]}) and is_active = true`;

  // Os 7 incluídos em 12/12/2026 entraram no banco (pelo preview) com a data de referência
  // antiga; corrige só enquanto ainda estiverem com ela, sem mexer em edição do admin.
  await sql`update public.developments set last_commercial_update = '2026-12-12T12:00:00.000Z'
    where slug = any(${[
      "reserva-dos-ramos-tatui",
      "reserva-central-parque-avare-2",
      "central-parque-avare-2",
      "novo-horizonte-linda-fanton-itatinga",
      "morada-dos-ipes-2-boituva",
      "swiss-park-vernate",
      "swiss-park-caieiras-zurich",
    ]}) and last_commercial_update = '2026-11-26T12:00:00.000Z'`;

  const devRows = await sql`select id::text as id, slug from public.developments`;
  const devIds = new Set(devRows.map((d) => String(d.id)));
  const devSlugs = new Set(devRows.map((d) => String(d.slug)));
  const missing = INITIAL_DEVELOPMENTS.filter(
    (dev) => !devIds.has(toUuid(dev.id)) && !devSlugs.has(dev.slug)
  );
  for (const dev of missing) {
    const regionId = dev.regionId ? regionDbId.get(dev.regionId) ?? dev.regionId : dev.regionId;
    await upsertDevelopmentDb(sql, { ...dev, regionId });
  }
  if (missing.length > 0) {
    console.info(`[catalogo] ${missing.length} loteamentos do catálogo inseridos no banco`);
  }
}

/**
 * Respostas que não têm coluna própria nas tabelas originais. Ficam numa tabela à parte
 * (criada na primeira utilização, sem alterar as existentes). Se ela falhar, o restante segue.
 */
let extrasReady = false;

async function ensureExtrasSchema(sql: SqlClient) {
  if (extrasReady) return;
  await sql`
    create table if not exists public.journey_extras (
      journey_id uuid primary key references public.journeys(id) on delete cascade,
      data jsonb not null,
      updated_at timestamptz not null default now()
    )
  `;
  extrasReady = true;
}

async function saveJourneyExtras(sql: SqlClient, journeyUuid: string, journey: ClientJourneyRecord) {
  const data = {
    profession: journey.client.profession || "",
    familyIncome: journey.client.familyIncome || "",
    hasProject: journey.projects.hasProject,
    downPaymentPercentage: journey.downPayment.percentage ?? null,
  };
  try {
    await ensureExtrasSchema(sql);
    await sql`
      insert into public.journey_extras (journey_id, data, updated_at)
      values (${journeyUuid}::uuid, ${JSON.stringify(data)}::jsonb, now())
      on conflict (journey_id) do update set data = excluded.data, updated_at = now()
    `;
  } catch (error) {
    console.error("[Neon journey extras]", error instanceof Error ? error.message : "erro");
  }
}

async function loadJourneyExtras(sql: SqlClient) {
  try {
    await ensureExtrasSchema(sql);
    const rows = await sql`select journey_id, data from public.journey_extras`;
    return new Map(rows.map((r) => [String(r.journey_id), r.data as Record<string, unknown>]));
  } catch (error) {
    console.error("[Neon journey extras]", error instanceof Error ? error.message : "erro");
    return new Map<string, Record<string, unknown>>();
  }
}

/** Uma ficha recarregada do banco mantém o mesmo cliente já ligado a ela. */
async function getClientIdDb(sql: SqlClient, journeyId: string): Promise<string> {
  const rows = await sql`
    select client_id from public.journeys where id = ${toUuid(journeyId)}::uuid limit 1
  `;
  return rows[0]?.client_id ? String(rows[0].client_id) : toUuid(`client:${journeyId}`);
}

/** Estados que a própria jornada do cliente pode gravar; os demais são da equipe */
const CLIENT_EVAL_STATUSES = ["aguardando_terreno", "aguardando_projetos", "em_analise_tecnica"];

/**
 * `team` só é verdadeiro na sessão administrativa. Sem ele, contrato, propostas, parecer técnico,
 * validação financeira e confirmação de reunião que vierem do navegador são ignorados.
 */
export async function saveJourneyDb(
  sql: SqlClient,
  journey: ClientJourneyRecord,
  { team = false }: { team?: boolean } = {}
) {
  const evaluation = team
    ? journey.technicalEvaluation
    : {
        propertyEvalStatus: CLIENT_EVAL_STATUSES.includes(journey.technicalEvaluation.propertyEvalStatus)
          ? journey.technicalEvaluation.propertyEvalStatus
          : "aguardando_terreno",
        constructionEvalStatus: CLIENT_EVAL_STATUSES.includes(journey.technicalEvaluation.constructionEvalStatus)
          ? journey.technicalEvaluation.constructionEvalStatus
          : "aguardando_projetos",
        propertyNotes: "",
        constructionNotes: "",
        evaluatedBy: "",
      };
  const financialStatus =
    team || journey.financial.status === "EM_ESTRUTURACAO" ? journey.financial.status : "DECLARADO";
  const journeyUuid = toUuid(journey.id);
  const clientUuid = await getClientIdDb(sql, journey.id);

  const purpose =
    journey.client.constructionPurpose === "morar" ||
    journey.client.constructionPurpose === "investir"
      ? journey.client.constructionPurpose
      : null;

  await sql`
    insert into public.clients (
      id, full_name, document, construction_purpose, email, whatsapp, lgpd_accepted, lgpd_accepted_at
    )
    values (
      ${clientUuid}::uuid,
      ${journey.client.fullName || ""},
      ${journey.client.document || ""},
      ${purpose},
      ${journey.client.email || ""},
      ${journey.client.whatsapp || ""},
      ${Boolean(journey.client.lgpdAccepted)},
      ${journey.client.lgpdAcceptedAt || null}::timestamptz
    )
    on conflict (id) do update set
      full_name = excluded.full_name,
      document = excluded.document,
      construction_purpose = excluded.construction_purpose,
      email = excluded.email,
      whatsapp = excluded.whatsapp,
      lgpd_accepted = excluded.lgpd_accepted,
      lgpd_accepted_at = excluded.lgpd_accepted_at
  `;

  await sql`
    insert into public.journeys (
      id, client_id, protocol, current_step, completion_percent, commercial_status, submitted_at
    )
    values (
      ${journeyUuid}::uuid,
      ${clientUuid}::uuid,
      ${journey.protocol || null},
      ${Math.max(1, Math.min(12, journey.currentStep || 1))},
      ${Math.min(100, Math.round(((journey.currentStep || 1) / 12) * 100))},
      ${(team && journey.contract.status) || "aguardando_aprovacao"},
      ${journey.submittedAt || null}::timestamptz
    )
    on conflict (id) do update set
      protocol = excluded.protocol,
      current_step = excluded.current_step,
      completion_percent = excluded.completion_percent,
      commercial_status = case when ${team}::boolean then excluded.commercial_status else journeys.commercial_status end,
      submitted_at = excluded.submitted_at
  `;

  await saveJourneyExtras(sql, journeyUuid, journey);

  if (journey.financial.modality) {
    const requestedConsultants = (journey.financial.requestedConsultantIds || []).map((id) =>
      toUuid(id)
    );
    await sql`
      insert into public.financial_structures (
        journey_id, modality, financial_status, answers, approximate_amount,
        requested_consultant_ids, consultant_indication_requested_at
      )
      values (
        ${journeyUuid}::uuid,
        ${journey.financial.modality},
        ${financialStatus || "DECLARADO"},
        ${JSON.stringify(journey.financial.answers || {})}::jsonb,
        ${journey.financial.approximateAmount ?? null},
        ${requestedConsultants}::uuid[],
        ${journey.financial.consultantIndicationRequestedAt || null}::timestamptz
      )
      on conflict (journey_id) do update set
        modality = excluded.modality,
        financial_status = case
          when not ${team}::boolean and financial_structures.financial_status::text in ('EM_ANALISE', 'VALIDADO')
          then financial_structures.financial_status else excluded.financial_status end,
        answers = excluded.answers,
        approximate_amount = excluded.approximate_amount,
        requested_consultant_ids = excluded.requested_consultant_ids,
        consultant_indication_requested_at = excluded.consultant_indication_requested_at
    `;
  }

  if (journey.land.ownershipStatus) {
    const landStandard = journey.land.landStandard ? journey.land.landStandard : null;
    await sql`
      insert into public.client_lands (
        journey_id, ownership_status, cep, street, street_number, no_number,
        complement, neighborhood, city, state, condominium_name, land_standard,
        block, lot_number, total_area_m2, preferred_region, max_budget,
        min_area_m2, preferred_development_type, gated_preference, purchase_timeline, search_notes
      )
      values (
        ${journeyUuid}::uuid,
        ${journey.land.ownershipStatus},
        ${journey.land.cep || ""},
        ${journey.land.street || ""},
        ${journey.land.streetNumber || ""},
        ${Boolean(journey.land.noNumber)},
        ${journey.land.complement || ""},
        ${journey.land.neighborhood || ""},
        ${journey.land.city || ""},
        ${journey.land.state || "SP"},
        ${journey.land.condominiumName || ""},
        ${landStandard},
        ${journey.land.block || ""},
        ${journey.land.lotNumber || ""},
        ${journey.land.totalAreaM2 ?? null},
        ${journey.land.preferredRegion || ""},
        ${journey.land.maxBudget ?? null},
        ${journey.land.minAreaM2 ?? null},
        ${journey.land.preferredDevelopmentType || ""},
        ${journey.land.gatedPreference || ""},
        ${journey.land.purchaseTimeline || ""},
        ${journey.land.searchNotes || ""}
      )
      on conflict (journey_id) do update set
        ownership_status = excluded.ownership_status,
        cep = excluded.cep,
        street = excluded.street,
        street_number = excluded.street_number,
        no_number = excluded.no_number,
        complement = excluded.complement,
        neighborhood = excluded.neighborhood,
        city = excluded.city,
        state = excluded.state,
        condominium_name = excluded.condominium_name,
        land_standard = excluded.land_standard,
        block = excluded.block,
        lot_number = excluded.lot_number,
        total_area_m2 = excluded.total_area_m2,
        preferred_region = excluded.preferred_region,
        max_budget = excluded.max_budget,
        min_area_m2 = excluded.min_area_m2,
        preferred_development_type = excluded.preferred_development_type,
        gated_preference = excluded.gated_preference,
        purchase_timeline = excluded.purchase_timeline,
        search_notes = excluded.search_notes
    `;
  }

  const techPartnerUuids = (journey.projects.requestedTechnicalPartnerIds || []).map((id) =>
    toUuid(id)
  );
  await sql`
    insert into public.client_projects (journey_id, has_project, requested_partner_ids)
    values (
      ${journeyUuid}::uuid,
      ${Boolean(journey.projects.hasProject)},
      ${techPartnerUuids}::uuid[]
    )
    on conflict (journey_id) do update set
      has_project = excluded.has_project,
      requested_partner_ids = excluded.requested_partner_ids
  `;

  const validDownPayment =
    typeof journey.downPayment.approximateAmount === "number" &&
    journey.downPayment.approximateAmount >= 50000
      ? journey.downPayment.approximateAmount
      : null;

  const duration = journey.schedulePlan.constructionDuration
    ? journey.schedulePlan.constructionDuration
    : null;

  const desiredDate =
    journey.schedulePlan.desiredStartDate &&
    /^\d{4}-\d{2}-\d{2}$/.test(journey.schedulePlan.desiredStartDate)
      ? journey.schedulePlan.desiredStartDate
      : null;

  const dbDownPaymentMethod =
    journey.downPayment.method === "cartao_credito"
      ? "outra"
      : journey.downPayment.method || null;

  await sql`
    insert into public.construction_plans (
      journey_id, down_payment_method, down_payment_amount, desired_start_date,
      construction_duration, is_estimated_date, accepts_anticipation, has_flexibility, timeline_notes
    )
    values (
      ${journeyUuid}::uuid,
      ${dbDownPaymentMethod},
      ${validDownPayment},
      ${desiredDate}::date,
      ${duration},
      ${Boolean(journey.schedulePlan.isEstimated)},
      ${Boolean(journey.schedulePlan.acceptsAnticipation)},
      ${Boolean(journey.schedulePlan.hasFlexibility)},
      ${journey.schedulePlan.notes || ""}
    )
    on conflict (journey_id) do update set
      down_payment_method = excluded.down_payment_method,
      down_payment_amount = excluded.down_payment_amount,
      desired_start_date = excluded.desired_start_date,
      construction_duration = excluded.construction_duration,
      is_estimated_date = excluded.is_estimated_date,
      accepts_anticipation = excluded.accepts_anticipation,
      has_flexibility = excluded.has_flexibility,
      timeline_notes = excluded.timeline_notes
  `;

  await sql`
    insert into public.technical_evaluations (
      journey_id, property_eval_status, construction_eval_status,
      property_notes, construction_notes, evaluated_by
    )
    values (
      ${journeyUuid}::uuid,
      ${evaluation.propertyEvalStatus},
      ${evaluation.constructionEvalStatus},
      ${evaluation.propertyNotes || ""},
      ${evaluation.constructionNotes || ""},
      ${evaluation.evaluatedBy || ""}
    )
    on conflict (journey_id) do update set
      property_eval_status = excluded.property_eval_status,
      construction_eval_status = excluded.construction_eval_status,
      property_notes = excluded.property_notes,
      construction_notes = excluded.construction_notes,
      evaluated_by = excluded.evaluated_by
    where ${team}::boolean or (coalesce(technical_evaluations.evaluated_by, '') = '' and coalesce(technical_evaluations.property_notes, '') = '' and coalesce(technical_evaluations.construction_notes, '') = '' and technical_evaluations.property_eval_status::text <> 'avaliacao_concluida' and technical_evaluations.construction_eval_status::text <> 'avaliacao_concluida')
  `;

  if (team) {
    await sql`
      insert into public.contracts (journey_id, status, signed_at, notes)
      values (
        ${journeyUuid}::uuid,
        ${journey.contract.status},
        ${journey.contract.signedAt || null}::timestamptz,
        ${journey.contract.notes || ""}
      )
      on conflict (journey_id) do update set
        status = excluded.status,
        signed_at = excluded.signed_at,
        notes = excluded.notes
    `;
  }

  for (const appt of journey.appointments || []) {
    if (!appt.desiredDate || !/^\d{4}-\d{2}-\d{2}$/.test(appt.desiredDate)) continue;
    const apptUuid = toUuid(appt.id);
    await sql`
      insert into public.appointments (
        id, journey_id, appointment_type, desired_date, desired_time, notes, status
      )
      values (
        ${apptUuid}::uuid,
        ${journeyUuid}::uuid,
        ${appt.appointmentType},
        ${appt.desiredDate}::date,
        ${appt.desiredTime || ""},
        ${appt.notes || ""},
        ${team ? appt.status || "aguardando_confirmacao" : appt.status === "cancelado" ? "cancelado" : "aguardando_confirmacao"}
      )
      on conflict (id) do update set
        appointment_type = excluded.appointment_type,
        desired_date = excluded.desired_date,
        desired_time = excluded.desired_time,
        notes = excluded.notes,
        status = case
          when ${team}::boolean or excluded.status::text = 'cancelado' then excluded.status
          else appointments.status end
      where appointments.journey_id = excluded.journey_id
    `;
  }

  for (const prop of (team && journey.proposals) || []) {
    const propUuid = toUuid(prop.id);
    const propDate =
      prop.proposalDate && /^\d{4}-\d{2}-\d{2}$/.test(prop.proposalDate)
        ? prop.proposalDate
        : new Date().toISOString().slice(0, 10);
    await sql`
      insert into public.proposals (
        id, journey_id, version, status, amount, responsible, notes, pdf_url, pdf_file_name, proposal_date
      )
      values (
        ${propUuid}::uuid,
        ${journeyUuid}::uuid,
        ${prop.version || 1},
        ${prop.status},
        ${prop.amount ?? null},
        ${prop.responsible || "Equipe Comercial"},
        ${prop.notes || ""},
        ${prop.pdfDataUrl || null},
        ${prop.pdfFileName || null},
        ${propDate}::date
      )
      on conflict (id) do update set
        status = excluded.status,
        amount = excluded.amount,
        responsible = excluded.responsible,
        notes = excluded.notes,
        pdf_url = excluded.pdf_url,
        pdf_file_name = excluded.pdf_file_name,
        proposal_date = excluded.proposal_date
    `;
  }

  for (const doc of journey.projects.files || []) {
    const docUuid = toUuid(doc.id);
    const allowedCat = [
      "arquitetonico",
      "estrutural",
      "hidraulico",
      "eletrico",
      "interiores",
      "outros",
    ].includes(doc.category)
      ? doc.category
      : "outros";
    await sql`
      insert into public.documents (
        id, journey_id, category, file_name, file_size, mime_type, file_url
      )
      values (
        ${docUuid}::uuid,
        ${journeyUuid}::uuid,
        ${allowedCat},
        ${doc.fileName},
        ${doc.fileSize || 0},
        ${doc.mimeType || "application/octet-stream"},
        ${doc.storagePath || doc.dataUrl || ""}
      )
      on conflict (id) do nothing
    `;
  }

  for (const media of journey.landMedia || []) {
    const mediaUuid = toUuid(media.id);
    const allowedMedia = [
      "frontal",
      "panoramica",
      "laterais",
      "acesso",
      "rua_entorno",
      "desniveis",
      "obstaculos",
      "video",
    ].includes(media.category)
      ? media.category
      : "frontal";
    await sql`
      insert into public.land_media (
        id, journey_id, media_category, file_name, mime_type, file_url
      )
      values (
        ${mediaUuid}::uuid,
        ${journeyUuid}::uuid,
        ${allowedMedia},
        ${media.fileName},
        ${media.mimeType || "image/jpeg"},
        ${media.storagePath || media.dataUrl || ""}
      )
      on conflict (id) do nothing
    `;
  }

  for (const log of (journey.activityLogs || []).slice(0, 15)) {
    const logUuid = toUuid(log.id);
    await sql`
      insert into public.activity_logs (id, journey_id, actor_type, actor_name, action, details)
      values (
        ${logUuid}::uuid,
        ${journeyUuid}::uuid,
        ${team || log.actorType !== "admin" ? log.actorType : "cliente"},
        ${log.actorName || "Sistema"},
        ${log.action},
        ${JSON.stringify({ text: log.details || "" })}::jsonb
      )
      on conflict (id) do nothing
    `;
  }
}

export async function savePurchaseInterestDb(
  sql: SqlClient,
  interest: PurchaseInterest,
  { team = false }: { team?: boolean } = {}
) {
  const id = toUuid(interest.id);
  const developmentId = toUuid(interest.developmentId);
  const lotId = interest.lotId ? toUuid(interest.lotId) : null;
  const partnerId = interest.partnerId ? toUuid(interest.partnerId) : null;

  let journeyId: string | null = null;
  if (interest.journeyId) {
    const candidate = toUuid(interest.journeyId);
    const existing = await sql`select id from public.journeys where id = ${candidate}::uuid limit 1`;
    if (existing.length > 0) {
      journeyId = candidate;
    }
  }

  await sql`
    insert into public.purchase_interests (
      id, journey_id, client_name, client_phone, client_email,
      development_id, lot_id, announced_price, interest_type,
      partner_id, status, notes
    )
    values (
      ${id}::uuid,
      ${journeyId}::uuid,
      ${interest.clientName || "Visitante da Jornada"},
      ${interest.clientPhone || ""},
      ${interest.clientEmail || ""},
      ${developmentId}::uuid,
      ${lotId}::uuid,
      ${interest.announcedPrice ?? null},
      ${interest.interestType},
      ${partnerId}::uuid,
      ${(team && interest.status) || "novo_interesse"},
      ${interest.notes || ""}
    )
    on conflict (id) do update set
      status = excluded.status,
      partner_id = excluded.partner_id,
      notes = excluded.notes
    where ${team}::boolean
  `;
}

export async function updatePurchaseInterestStatusDb(
  sql: SqlClient,
  payload: {
    interestId: string;
    status: InterestPipelineStatus;
    partnerId?: string;
    notes?: string;
  }
) {
  const id = toUuid(payload.interestId);
  const partnerId = payload.partnerId ? toUuid(payload.partnerId) : null;
  await sql`
    update public.purchase_interests
    set
      status = ${payload.status},
      partner_id = coalesce(${partnerId}::uuid, partner_id),
      notes = coalesce(${payload.notes ?? null}, notes)
    where id = ${id}::uuid
  `;
}

// Grava no banco as capas escolhidas (lib/developmentCovers) para loteamentos que
// ainda não têm capa. Só preenche campo vazio; uma vez por instância do servidor.
let coversPersisted = false;
async function persistMissingCovers(sql: SqlClient, devRows: Record<string, unknown>[]) {
  if (coversPersisted) return;
  coversPersisted = true;
  const pending = devRows.filter((d) => {
    const cover = getDevelopmentCover(String(d.slug));
    if (!cover) return false;
    const current = String(d.cover_image_url || "");
    return !current || (cover.replaces ?? []).includes(current);
  });
  if (pending.length === 0) return;
  try {
    await Promise.all(
      pending.map((d) => {
        const cover = getDevelopmentCover(String(d.slug))!;
        const replaceable = cover.replaces ?? [];
        // Só troca capa vazia ou uma capa antiga conhecida; nunca sobrescreve a escolhida no admin
        return sql`update public.developments
          set cover_image_url = ${cover.url}
          where id = ${d.id as string}
            and (cover_image_url is null or cover_image_url = '' or cover_image_url = any(${replaceable}))`;
      })
    );
    for (const d of pending) d.cover_image_url = getDevelopmentCover(String(d.slug))!.url;
    console.info(`[capas] ${pending.length} capas gravadas no banco`);
  } catch (err) {
    coversPersisted = false;
    console.error("[capas] falha ao gravar capas", err instanceof Error ? err.message : "erro");
  }
}

export async function loadPlatformSnapshot(sql: SqlClient) {
  await seedDatabaseIfEmpty(sql);
  await syncMissingCatalogDb(sql);

  const extras = await loadJourneyExtras(sql);

  const [
    regionRows,
    devRows,
    lotRows,
    partnerRows,
    consultantRows,
    techRows,
    journeyRows,
    financialRows,
    landRows,
    projectRows,
    docRows,
    mediaRows,
    planRows,
    apptRows,
    evalRows,
    propRows,
    contractRows,
    logRows,
    interestRows,
  ] = await Promise.all([
    sql`select * from public.regions order by display_order asc, name asc`,
    sql`select * from public.developments order by is_featured_launch desc, name asc`,
    sql`select * from public.lots order by block asc, lot_number asc`,
    sql`select * from public.real_estate_partners order by name asc`,
    sql`select * from public.financial_consultants order by display_order asc, name asc`,
    sql`select * from public.technical_partners order by name asc`,
    sql`
      select j.*, c.full_name, c.document, c.construction_purpose, c.email, c.whatsapp, c.lgpd_accepted, c.lgpd_accepted_at
      from public.journeys j
      join public.clients c on c.id = j.client_id
      order by j.updated_at desc
    `,
    sql`select * from public.financial_structures`,
    sql`select * from public.client_lands`,
    sql`select * from public.client_projects`,
    sql`select * from public.documents order by uploaded_at desc`,
    sql`select * from public.land_media order by uploaded_at desc`,
    sql`select * from public.construction_plans`,
    sql`select * from public.appointments order by created_at desc`,
    sql`select * from public.technical_evaluations`,
    sql`select * from public.proposals order by version desc, created_at desc`,
    sql`select * from public.contracts`,
    sql`select * from public.activity_logs order by created_at desc limit 500`,
    sql`
      select pi.*, d.name as development_name, l.block as lot_block, l.lot_number as lot_number, p.name as partner_name
      from public.purchase_interests pi
      left join public.developments d on d.id = pi.development_id
      left join public.lots l on l.id = pi.lot_id
      left join public.real_estate_partners p on p.id = pi.partner_id
      order by pi.created_at desc
    `,
  ]);

  const regions: Region[] = regionRows.map((r) => ({
    id: String(r.id),
    slug: String(r.slug),
    name: String(r.name),
    description: String(r.description || ""),
    cities: Array.isArray(r.cities) ? r.cities.map(String) : [],
    isPriority: Boolean(r.is_priority),
    displayOrder: Number(r.display_order || 0),
    active: Boolean(r.active),
  }));

  // Antes de montar a lista, para a resposta já sair com a capa gravada (inclusive as trocadas)
  await persistMissingCovers(sql, devRows);
  const developments: Development[] = devRows.map((d) => ({
    id: String(d.id),
    slug: String(d.slug),
    name: String(d.name),
    description: String(d.description || ""),
    regionId: d.region_id ? String(d.region_id) : "",
    city: String(d.city),
    state: String(d.state || "SP"),
    address: String(d.address || ""),
    latitude: num(d.latitude) ?? undefined,
    longitude: num(d.longitude) ?? undefined,
    distanceFromSpKm: num(d.distance_from_sp_km),
    highwayAccess: Array.isArray(d.highway_access) ? d.highway_access.map(String) : [],
    developerName: String(d.developer_name || ""),
    partnerId: d.partner_id ? String(d.partner_id) : undefined,
    commercialContactName: String(d.commercial_contact_name || ""),
    commercialPhone: String(d.commercial_phone || ""),
    commercialWhatsapp: String(d.commercial_whatsapp || ""),
    website: d.website ? String(d.website) : undefined,
    developmentType: String(d.development_type) as DevelopmentType,
    landStandard: d.land_standard
      ? (String(d.land_standard) as Development["landStandard"])
      : undefined,
    commercialStatus: String(d.commercial_status) as CommercialStatus,
    priceConfirmed: Boolean(d.price_confirmed),
    startingPrice: num(d.starting_price),
    minLotAreaM2: num(d.min_lot_area_m2),
    maxLotAreaM2: num(d.max_lot_area_m2),
    paymentConditions: Array.isArray(d.payment_conditions)
      ? d.payment_conditions.map(String)
      : [],
    paymentSummary: String(d.payment_summary || ""),
    infrastructure: Array.isArray(d.infrastructure) ? d.infrastructure.map(String) : [],
    referencePoints: Array.isArray(d.reference_points) ? d.reference_points.map(String) : [],
    documentationReference: String(d.documentation_reference || ""),
    institutionalPresentationUrl: d.institutional_presentation_url
      ? String(d.institutional_presentation_url)
      : undefined,
    masterplanUrl: d.masterplan_url ? String(d.masterplan_url) : undefined,
    coverImageUrl: d.cover_image_url
      ? String(d.cover_image_url)
      : getDevelopmentCover(String(d.slug))?.url,
    galleryImages: Array.isArray(d.gallery_images) ? d.gallery_images.map(String) : [],
    videoUrls: Array.isArray(d.video_urls) ? d.video_urls.map(String) : [],
    isFeaturedLaunch: Boolean(d.is_featured_launch),
    isNew: Boolean(d.is_new),
    googleRating: num(d.google_rating),
    googleReviewsCount: num(d.google_reviews_count),
    googleMapsUrl: d.google_maps_url ? String(d.google_maps_url) : undefined,
    isActive: Boolean(d.is_active),
    lastCommercialUpdate: iso(d.last_commercial_update),
  }));


  const lots: Lot[] = lotRows.map((l) => ({
    id: String(l.id),
    developmentId: String(l.development_id),
    block: String(l.block),
    lotNumber: String(l.lot_number),
    areaM2: Number(l.area_m2 || 0),
    frontM: num(l.front_m) ?? undefined,
    depthM: num(l.depth_m) ?? undefined,
    topography: String(l.topography || "A confirmar"),
    internalLocation: String(l.internal_location || ""),
    price: num(l.price),
    downPayment: num(l.down_payment),
    installmentSummary: String(l.installment_summary || ""),
    condoFee: num(l.condo_fee),
    iptuAnnual: num(l.iptu_annual),
    availability: String(l.availability) as LotAvailability,
    lastUpdatedAt: iso(l.last_updated_at),
  }));

  const realEstatePartners: RealEstatePartner[] = partnerRows.map((p) => ({
    id: String(p.id),
    name: String(p.name),
    company: String(p.company || ""),
    partnerType: String(p.partner_type) as RealEstatePartner["partnerType"],
    logoOrPhotoUrl: p.logo_or_photo_url ? String(p.logo_or_photo_url) : undefined,
    phone: String(p.phone || ""),
    whatsapp: String(p.whatsapp || ""),
    email: String(p.email || ""),
    linkedDevelopmentIds: developments
      .filter((d) => d.partnerId === String(p.id))
      .map((d) => d.id),
    servedRegions: Array.isArray(p.served_regions) ? p.served_regions.map(String) : [],
    active: Boolean(p.active),
  }));

  const financialConsultants: FinancialConsultant[] = consultantRows.map((c) => ({
    id: String(c.id),
    name: String(c.name),
    company: String(c.company || ""),
    specialty: String(c.specialty || ""),
    bio: String(c.bio || ""),
    photoUrl: c.photo_url ? String(c.photo_url) : undefined,
    whatsapp: String(c.whatsapp || ""),
    contactLink: c.contact_link ? String(c.contact_link) : undefined,
    active: Boolean(c.active),
  }));

  const technicalPartners: TechnicalPartner[] = techRows.map((t) => ({
    id: String(t.id),
    name: String(t.name),
    specialty: String(t.specialty) as TechnicalPartner["specialty"],
    presentation: String(t.presentation || ""),
    portfolioUrl: t.portfolio_url ? String(t.portfolio_url) : undefined,
    photoOrLogoUrl: t.photo_or_logo_url ? String(t.photo_or_logo_url) : undefined,
    whatsapp: String(t.whatsapp || ""),
    contactLink: t.contact_link ? String(t.contact_link) : undefined,
    active: Boolean(t.active),
  }));

  const finByJourney = new Map(financialRows.map((r) => [String(r.journey_id), r]));
  const landByJourney = new Map(landRows.map((r) => [String(r.journey_id), r]));
  const projByJourney = new Map(projectRows.map((r) => [String(r.journey_id), r]));
  const planByJourney = new Map(planRows.map((r) => [String(r.journey_id), r]));
  const evalByJourney = new Map(evalRows.map((r) => [String(r.journey_id), r]));
  const contractByJourney = new Map(contractRows.map((r) => [String(r.journey_id), r]));

  const journeys: ClientJourneyRecord[] = journeyRows.map((j) => {
    const jid = String(j.id);
    const fin = finByJourney.get(jid);
    const land = landByJourney.get(jid);
    const proj = projByJourney.get(jid);
    const plan = planByJourney.get(jid);
    const ev = evalByJourney.get(jid);
    const ct = contractByJourney.get(jid);

    const files: UploadedFileRecord[] = docRows
      .filter((d) => String(d.journey_id) === jid)
      .map((d) => ({
        id: String(d.id),
        category: String(d.category),
        fileName: String(d.file_name),
        fileSize: Number(d.file_size || 0),
        mimeType: String(d.mime_type || "application/octet-stream"),
        storagePath: String(d.file_url || ""),
        uploadedAt: iso(d.uploaded_at),
      }));

    const landMedia: UploadedFileRecord[] = mediaRows
      .filter((m) => String(m.journey_id) === jid)
      .map((m) => ({
        id: String(m.id),
        category: String(m.media_category),
        fileName: String(m.file_name),
        fileSize: 0,
        mimeType: String(m.mime_type || "image/jpeg"),
        storagePath: String(m.file_url || ""),
        uploadedAt: iso(m.uploaded_at),
      }));

    const appointments: AppointmentRecord[] = apptRows
      .filter((a) => String(a.journey_id) === jid)
      .map((a) => ({
        id: String(a.id),
        appointmentType: String(a.appointment_type) as AppointmentRecord["appointmentType"],
        desiredDate: dateStr(a.desired_date),
        desiredTime: String(a.desired_time || ""),
        notes: String(a.notes || ""),
        status: String(a.status) as AppointmentRecord["status"],
        createdAt: iso(a.created_at),
      }));

    const proposals: ProposalRecord[] = propRows
      .filter((p) => String(p.journey_id) === jid)
      .map((p) => ({
        id: String(p.id),
        version: Number(p.version || 1),
        status: String(p.status) as ProposalStatus,
        amount: num(p.amount),
        responsible: String(p.responsible || "Equipe Comercial"),
        notes: String(p.notes || ""),
        pdfFileName: p.pdf_file_name ? String(p.pdf_file_name) : undefined,
        pdfDataUrl: p.pdf_url ? String(p.pdf_url) : undefined,
        proposalDate: dateStr(p.proposal_date),
        createdAt: iso(p.created_at),
      }));

    const activityLogs: ActivityLog[] = logRows
      .filter((l) => String(l.journey_id) === jid)
      .map((l) => ({
        id: String(l.id),
        actorType: String(l.actor_type) as ActivityLog["actorType"],
        actorName: String(l.actor_name || "Sistema"),
        action: String(l.action || ""),
        details:
          l.details && typeof l.details === "object" && "text" in l.details
            ? String((l.details as { text?: string }).text || "")
            : undefined,
        createdAt: iso(l.created_at),
      }));

    const extra = extras.get(jid);

    return {
      id: jid,
      protocol: j.protocol ? String(j.protocol) : null,
      currentStep: Number(j.current_step || 1),
      createdAt: iso(j.created_at),
      updatedAt: iso(j.updated_at),
      submittedAt: j.submitted_at ? iso(j.submitted_at) : null,
      client: {
        fullName: String(j.full_name || ""),
        email: String(j.email || ""),
        whatsapp: String(j.whatsapp || ""),
        document: String(j.document || ""),
        profession: String(extra?.profession || ""),
        familyIncome: String(extra?.familyIncome || ""),
        constructionPurpose:
          j.construction_purpose === "morar" || j.construction_purpose === "investir"
            ? j.construction_purpose
            : "",
        lgpdAccepted: Boolean(j.lgpd_accepted),
        lgpdAcceptedAt: j.lgpd_accepted_at ? iso(j.lgpd_accepted_at) : null,
      },
      financial: {
        modality: fin ? (String(fin.modality) as FinancialModality) : null,
        status: fin ? (String(fin.financial_status) as FinancialStatus) : "DECLARADO",
        answers:
          fin && fin.answers && typeof fin.answers === "object"
            ? (fin.answers as Record<string, string | boolean | number>)
            : {},
        approximateAmount: fin ? num(fin.approximate_amount) : null,
        requestedConsultantIds:
          fin && Array.isArray(fin.requested_consultant_ids)
            ? fin.requested_consultant_ids.map(String)
            : [],
        consultantIndicationRequestedAt:
          fin && fin.consultant_indication_requested_at
            ? iso(fin.consultant_indication_requested_at)
            : null,
      },
      land: {
        ownershipStatus: land
          ? (String(land.ownership_status) as LandOwnershipStatus)
          : null,
        cep: land ? String(land.cep || "") : "",
        street: land ? String(land.street || "") : "",
        streetNumber: land ? String(land.street_number || "") : "",
        noNumber: land ? Boolean(land.no_number) : false,
        complement: land ? String(land.complement || "") : "",
        neighborhood: land ? String(land.neighborhood || "") : "",
        city: land ? String(land.city || "") : "",
        state: land ? String(land.state || "SP") : "SP",
        condominiumName: land ? String(land.condominium_name || "") : "",
        landStandard:
          land && land.land_standard
            ? (String(land.land_standard) as ClientJourneyRecord["land"]["landStandard"])
            : "",
        block: land ? String(land.block || "") : "",
        lotNumber: land ? String(land.lot_number || "") : "",
        totalAreaM2: land ? num(land.total_area_m2) : null,
        preferredRegion: land ? String(land.preferred_region || "") : "",
        maxBudget: land ? num(land.max_budget) : null,
        minAreaM2: land ? num(land.min_area_m2) : null,
        preferredDevelopmentType: land ? String(land.preferred_development_type || "") : "",
        gatedPreference:
          land &&
          (land.gated_preference === "condominio_fechado" ||
            land.gated_preference === "loteamento_aberto" ||
            land.gated_preference === "indiferente")
            ? land.gated_preference
            : "",
        purchaseTimeline: land ? String(land.purchase_timeline || "") : "",
        searchNotes: land ? String(land.search_notes || "") : "",
        viewedDevelopmentIds: [],
        favoriteLotIds: [],
        favoriteDevelopmentIds: [],
      },
      projects: {
        hasProject:
          extra && "hasProject" in extra
            ? (extra.hasProject as boolean | null)
            : proj
              ? Boolean(proj.has_project)
              : null,
        files,
        requestedTechnicalPartnerIds:
          proj && Array.isArray(proj.requested_partner_ids)
            ? proj.requested_partner_ids.map(String)
            : [],
      },
      downPayment: {
        method:
          plan && plan.down_payment_method
            ? ((String(plan.down_payment_method) === "outra"
                ? "cartao_credito"
                : String(plan.down_payment_method)) as DownPaymentMethod)
            : null,
        percentage: num(extra?.downPaymentPercentage),
        approximateAmount: plan ? num(plan.down_payment_amount) : null,
      },
      schedulePlan: {
        desiredStartDate: plan ? dateStr(plan.desired_start_date) : "",
        constructionDuration:
          plan && plan.construction_duration
            ? (String(
                plan.construction_duration
              ) as ClientJourneyRecord["schedulePlan"]["constructionDuration"])
            : "",
        isEstimated: plan ? Boolean(plan.is_estimated_date) : false,
        acceptsAnticipation: plan ? Boolean(plan.accepts_anticipation) : false,
        hasFlexibility: plan ? Boolean(plan.has_flexibility) : false,
        notes: plan ? String(plan.timeline_notes || "") : "",
      },
      landMedia,
      appointments,
      technicalEvaluation: {
        propertyEvalStatus: ev
          ? (String(ev.property_eval_status) as TechnicalEvalStatus)
          : "aguardando_terreno",
        constructionEvalStatus: ev
          ? (String(ev.construction_eval_status) as TechnicalEvalStatus)
          : "aguardando_projetos",
        propertyNotes: ev ? String(ev.property_notes || "") : "",
        constructionNotes: ev ? String(ev.construction_notes || "") : "",
        evaluatedBy: ev ? String(ev.evaluated_by || "") : "",
        updatedAt: ev ? iso(ev.updated_at) : null,
      },
      proposals,
      contract: {
        status: ct ? (String(ct.status) as ContractStatus) : "aguardando_aprovacao",
        signedAt: ct && ct.signed_at ? iso(ct.signed_at) : null,
        notes: ct ? String(ct.notes || "") : "",
        updatedAt: ct ? iso(ct.updated_at) : null,
      },
      activityLogs,
    };
  });

  const purchaseInterests: PurchaseInterest[] = interestRows.map((i) => ({
    id: String(i.id),
    journeyId: i.journey_id ? String(i.journey_id) : "",
    clientName: String(i.client_name || "Visitante da Jornada"),
    clientPhone: String(i.client_phone || ""),
    clientEmail: String(i.client_email || ""),
    developmentId: String(i.development_id),
    developmentName: String(i.development_name || "Empreendimento"),
    lotId: i.lot_id ? String(i.lot_id) : undefined,
    lotLabel:
      i.lot_block && i.lot_number
        ? `Quadra ${String(i.lot_block)} / Lote ${String(i.lot_number)}`
        : undefined,
    announcedPrice: num(i.announced_price),
    interestType: String(i.interest_type) as InterestType,
    partnerId: i.partner_id ? String(i.partner_id) : undefined,
    partnerName: i.partner_name ? String(i.partner_name) : undefined,
    status: String(i.status) as InterestPipelineStatus,
    notes: i.notes ? String(i.notes) : undefined,
    createdAt: iso(i.created_at),
    updatedAt: iso(i.updated_at),
  }));

  return {
    regions,
    developments,
    lots,
    realEstatePartners,
    financialConsultants,
    technicalPartners,
    journeys,
    purchaseInterests,
  };
}

export async function deleteJourneyDb(sql: SqlClient, journeyId: string) {
  const journeyUuid = toUuid(journeyId);
  const clientUuid = await getClientIdDb(sql, journeyId);
  await keepConsentProof(sql, journeyUuid);
  await sql`delete from public.purchase_interests where journey_id = ${journeyUuid}::uuid`;
  await sql`delete from public.journeys where id = ${journeyUuid}::uuid`;
  await sql`delete from public.clients where id = ${clientUuid}::uuid`;
}

/** Dados mínimos para conferir se quem grava uma ficha é o dono dela (sem carregar o resto). */
export async function getJourneyIdentityDb(
  sql: SqlClient,
  journeyId: string
): Promise<{
  id: string;
  protocol: string | null;
  fullName: string;
  email: string;
  whatsapp: string;
  desiredStartDate: string | null;
} | null> {
  const journeyUuid = toUuid(journeyId);
  const rows = await sql`
    select j.id, j.protocol, c.full_name, c.email, c.whatsapp,
      to_char(cp.desired_start_date, 'YYYY-MM-DD') as desired_start_date
    from public.journeys j
    left join public.clients c on c.id = j.client_id
    left join public.construction_plans cp on cp.journey_id = j.id
    where j.id = ${journeyUuid}::uuid
    limit 1
  `;
  const r = rows[0];
  if (!r) return null;
  return {
    id: String(r.id),
    protocol: r.protocol ? String(r.protocol) : null,
    fullName: r.full_name ? String(r.full_name) : "",
    email: r.email ? String(r.email) : "",
    whatsapp: r.whatsapp ? String(r.whatsapp) : "",
    desiredStartDate: r.desired_start_date ? String(r.desired_start_date) : null,
  };
}

/** Busca a ficha pelo protocolo para a retomada (a conferência do contato é feita na rota). */
export async function findJourneyIdByProtocolDb(sql: SqlClient, protocol: string): Promise<string | null> {
  const rows = await sql`
    select id from public.journeys where upper(protocol) = ${protocol.trim().toUpperCase()} limit 1
  `;
  return rows[0] ? String(rows[0].id) : null;
}

/** Ficha mais recente de um e-mail (para enviar o link de acesso). */
export async function findJourneyIdByEmailDb(sql: SqlClient, email: string): Promise<string | null> {
  const rows = await sql`
    select j.id from public.journeys j
    join public.clients c on c.id = j.client_id
    where lower(c.email) = ${email.trim().toLowerCase()}
    order by j.updated_at desc
    limit 1
  `;
  return rows[0] ? String(rows[0].id) : null;
}

/** Datas das reuniões já gravadas de uma ficha (para aceitar só datas novas a partir de hoje). */
export async function getAppointmentDatesDb(sql: SqlClient, journeyId: string): Promise<Map<string, string>> {
  const rows = await sql`
    select id, to_char(desired_date, 'YYYY-MM-DD') as desired_date
    from public.appointments where journey_id = ${toUuid(journeyId)}::uuid
  `;
  return new Map(rows.map((r) => [String(r.id), String(r.desired_date)]));
}

/** Horários ocupados numa data, sem nenhum dado de quem marcou. */
export async function getBookedTimesDb(sql: SqlClient, date: string): Promise<string[]> {
  const rows = await sql`
    select distinct desired_time from public.appointments
    where desired_date = ${date}::date and status <> 'cancelado'
  `;
  return rows.map((r) => String(r.desired_time)).filter(Boolean);
}
