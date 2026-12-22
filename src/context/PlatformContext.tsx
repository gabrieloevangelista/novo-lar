"use client";

import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import type {
  ActivityLog,
  ClientJourneyRecord,
  Development,
  FinancialConsultant,
  InterestPipelineStatus,
  InterestType,
  Lot,
  PurchaseInterest,
  RealEstatePartner,
  Region,
  TechnicalPartner,
} from "@/types/platform";
import {
  INITIAL_DEVELOPMENTS,
  INITIAL_FINANCIAL_CONSULTANTS,
  INITIAL_LOTS,
  INITIAL_REAL_ESTATE_PARTNERS,
  INITIAL_REGIONS,
  INITIAL_TECHNICAL_PARTNERS,
} from "@/lib/seedData";
import { createEmptyJourney, generateProtocol } from "@/lib/journeyEngine";
import { track } from "@/lib/analytics";
import { dedupeJourneys, sameLead } from "@/lib/leads";
import { RETIRED_DEVELOPMENT_SLUGS } from "@/lib/alphavilleCatalog";

function postJson(url: string, body: unknown, method: "POST" | "PATCH" | "DELETE" = "POST") {
  fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {
    // Fallback local mantém o estado mesmo sem conexão
  });
}

// v2: o navegador guarda só as fichas do próprio visitante (a v1 chegou a guardar dados de outros clientes)
const STORAGE_KEY = "lar-dos-sonhos:platform-v2";
const LEGACY_STORAGE_KEY = "lar-dos-sonhos:platform-v1";
const LEGACY_ADMIN_SESSION_KEY = "lar-dos-sonhos:admin-session-v1";

interface PersistedState {
  activeJourneyId: string;
  journeys: ClientJourneyRecord[];
  regions: Region[];
  developments: Development[];
  lots: Lot[];
  realEstatePartners: RealEstatePartner[];
  financialConsultants: FinancialConsultant[];
  technicalPartners: TechnicalPartner[];
  purchaseInterests: PurchaseInterest[];
}

interface AdminSession {
  email: string;
  name: string;
  loggedInAt: string;
}

function buildAdminSession(email: string): AdminSession {
  return {
    email,
    name: email.split("@")[0].replace(/[._-]/g, " "),
    loggedInAt: new Date().toISOString(),
  };
}

interface PlatformContextValue {
  hydrated: boolean;
  databaseMode: boolean;
  activeJourney: ClientJourneyRecord;
  journeys: ClientJourneyRecord[];
  regions: Region[];
  developments: Development[];
  lots: Lot[];
  realEstatePartners: RealEstatePartner[];
  financialConsultants: FinancialConsultant[];
  technicalPartners: TechnicalPartner[];
  purchaseInterests: PurchaseInterest[];
  adminSession: AdminSession | null;

  // Client journey actions
  updateActiveJourney: (
    updater: (prev: ClientJourneyRecord) => ClientJourneyRecord,
    logAction?: string
  ) => void;
  goToStep: (stepNumber: number) => void;
  submitActiveJourney: () => string;
  startNewJourney: () => void;
  consolidateActiveJourney: () => void;
  resumeJourneyById: (journeyId: string) => void;
  resumeJourneyByProtocol: (protocol: string, contact: string) => Promise<boolean>;
  resumeJourneyByToken: (token: string) => Promise<boolean>;
  recordDevelopmentView: (developmentId: string) => void;
  toggleFavoriteLot: (lotId: string) => void;
  toggleFavoriteDevelopment: (developmentId: string) => void;
  createPurchaseInterest: (payload: {
    developmentId: string;
    lotId?: string;
    interestType: InterestType;
    notes?: string;
  }) => PurchaseInterest;

  // Admin auth
  loginAdmin: (email: string, password: string, code?: string) => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => void;

  // Admin journey management
  updateJourneyById: (
    journeyId: string,
    updater: (prev: ClientJourneyRecord) => ClientJourneyRecord,
    logAction?: string
  ) => void;
  deleteJourneyById: (journeyId: string) => void;

  // Admin catalog CRUD
  upsertRegion: (region: Region) => void;
  deleteRegion: (regionId: string) => void;
  upsertDevelopment: (dev: Development) => void;
  deleteDevelopment: (devId: string) => void;
  upsertLot: (lot: Lot) => void;
  deleteLot: (lotId: string) => void;

  // Admin partners CRUD
  upsertRealEstatePartner: (partner: RealEstatePartner) => void;
  deleteRealEstatePartner: (id: string) => void;
  upsertFinancialConsultant: (consultant: FinancialConsultant) => void;
  deleteFinancialConsultant: (id: string) => void;
  upsertTechnicalPartner: (partner: TechnicalPartner) => void;
  deleteTechnicalPartner: (id: string) => void;

  // Admin interest pipeline
  updateInterestStatus: (
    interestId: string,
    status: InterestPipelineStatus,
    partnerId?: string,
    notes?: string
  ) => void;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

function createDefaultState(): PersistedState {
  const firstJourney = createEmptyJourney();
  return {
    activeJourneyId: firstJourney.id,
    journeys: [firstJourney],
    regions: INITIAL_REGIONS,
    developments: INITIAL_DEVELOPMENTS,
    lots: INITIAL_LOTS,
    realEstatePartners: INITIAL_REAL_ESTATE_PARTNERS,
    financialConsultants: INITIAL_FINANCIAL_CONSULTANTS,
    technicalPartners: INITIAL_TECHNICAL_PARTNERS,
    purchaseInterests: [],
  };
}

export function PlatformProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => createDefaultState());
  const [hydrated, setHydrated] = useState(false);
  const [databaseMode, setDatabaseMode] = useState(false);
  const [adminSession, setAdminSession] = useState<AdminSession | null>(null);
  const journeySyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const adminLoadedIdsRef = useRef<Set<string>>(new Set());

  // Carrega dados persistidos no Neon PostgreSQL quando DATABASE_URL está configurada.
  // O servidor devolve o catálogo e só as fichas deste visitante (ou todas, na sessão admin).
  const loadBootstrap = (isCancelled: () => boolean = () => false) => {
    fetch("/api/platform/bootstrap", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (payload: {
          databaseMode?: boolean;
          isAdmin?: boolean;
          data?: {
            regions: Region[];
            developments: Development[];
            lots: Lot[];
            realEstatePartners: RealEstatePartner[];
            financialConsultants: FinancialConsultant[];
            technicalPartners: TechnicalPartner[];
            journeys: ClientJourneyRecord[];
            purchaseInterests: PurchaseInterest[];
          };
        } | null) => {
          if (isCancelled() || !payload?.databaseMode || !payload.data) return;
          setDatabaseMode(true);
          const db = payload.data;
          adminLoadedIdsRef.current = payload.isAdmin
            ? new Set(db.journeys.map((j) => j.id))
            : new Set();
          setState((prev) => {
            const dbJourneyIds = new Set(db.journeys.map((j) => j.id));
            const localActive = prev.journeys.find((j) => j.id === prev.activeJourneyId);
            const mergedJourneys =
              localActive && !dbJourneyIds.has(localActive.id)
                ? [localActive, ...db.journeys]
                : db.journeys.length > 0
                  ? db.journeys
                  : prev.journeys;

            const nextActiveId = mergedJourneys.some((j) => j.id === prev.activeJourneyId)
              ? prev.activeJourneyId
              : mergedJourneys[0]?.id || prev.activeJourneyId;

            return {
              ...prev,
              activeJourneyId: nextActiveId,
              journeys: mergedJourneys,
              regions: db.regions.length > 0 ? db.regions : prev.regions,
              developments: db.developments.length > 0 ? db.developments : prev.developments,
              lots: db.lots,
              realEstatePartners: db.realEstatePartners,
              financialConsultants: db.financialConsultants,
              technicalPartners: db.technicalPartners,
              purchaseInterests: db.purchaseInterests,
            };
          });
        }
      )
      .catch(() => {
        // Permanece em modo local
      });
  };

  useEffect(() => {
    let cancelled = false;
    try {
      let raw = window.localStorage.getItem(STORAGE_KEY);
      const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!raw && legacyRaw) {
        // Migração: mantém só a ficha ativa deste navegador e descarta o restante
        const legacy = JSON.parse(legacyRaw) as Partial<PersistedState>;
        const own = (legacy.journeys || []).filter((j) => j.id === legacy.activeJourneyId);
        raw = JSON.stringify({
          ...legacy,
          journeys: own,
          purchaseInterests: (legacy.purchaseInterests || []).filter((i) =>
            own.some((j) => j.id === i.journeyId)
          ),
        });
      }
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
      window.localStorage.removeItem(LEGACY_ADMIN_SESSION_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        if (parsed.journeys && parsed.journeys.length > 0) {
          // Loteamentos retirados do catálogo não voltam pelo armazenamento local.
          const savedDevs = (parsed.developments || []).filter(
            (d) => !RETIRED_DEVELOPMENT_SLUGS.includes(d.slug)
          );
          const savedDevIds = new Set(savedDevs.map((d) => d.id));
          // Dados salvos de uma visita anterior vêm do banco (id UUID), e o catálogo inicial usa
          // ids "dev-…": compara também pelo slug para não mostrar cada loteamento duas vezes.
          const savedDevSlugs = new Set(savedDevs.map((d) => d.slug));
          const savedRegs = parsed.regions || [];
          const seedRegIds = new Set(INITIAL_REGIONS.map((r) => r.id));
          const customRegs = savedRegs.filter(
            (r) => !seedRegIds.has(r.id) && r.id !== "reg-outras"
          );
          const mergedRegions = [...INITIAL_REGIONS, ...customRegs];

          const mergedDevs = [
            ...savedDevs.map((d) => {
              const seedMatch = INITIAL_DEVELOPMENTS.find((s) => s.id === d.id || s.slug === d.slug);
              if (seedMatch) {
                return {
                  ...d,
                  regionId: seedMatch.regionId,
                  website: seedMatch.website || d.website,
                  isNew: d.isNew ?? seedMatch.isNew,
                  landStandard: d.landStandard || seedMatch.landStandard,
                  minLotAreaM2: d.minLotAreaM2 ?? seedMatch.minLotAreaM2,
                  maxLotAreaM2: d.maxLotAreaM2 ?? seedMatch.maxLotAreaM2,
                  googleRating: d.googleRating ?? seedMatch.googleRating ?? null,
                  googleReviewsCount:
                    d.googleReviewsCount ?? seedMatch.googleReviewsCount ?? null,
                  developerName:
                    seedMatch.developerName.includes("Momentum") &&
                    !d.developerName.includes("Momentum")
                      ? seedMatch.developerName
                      : d.developerName,
                };
              }
              return d;
            }),
            ...INITIAL_DEVELOPMENTS.filter((s) => !savedDevIds.has(s.id) && !savedDevSlugs.has(s.slug)),
          ];

          setState((prev) => ({
            ...prev,
            ...parsed,
            regions: mergedRegions,
            developments: mergedDevs.length ? mergedDevs : INITIAL_DEVELOPMENTS,
          }));
        }
      }
    } catch {
      // Fallback to default state if storage is unavailable
    } finally {
      setHydrated(true);
    }

    // Sessão administrativa é validada no servidor (cookie HttpOnly), nunca no navegador
    fetch("/api/admin/session", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { admin?: boolean; email?: string | null } | null) => {
        if (cancelled || !data?.admin || !data.email) return;
        setAdminSession(buildAdminSession(data.email));
      })
      .catch(() => {
        // silencioso
      });

    loadBootstrap(() => cancelled);

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const adminIds = adminLoadedIdsRef.current;
      const persisted: PersistedState =
        adminIds.size > 0
          ? {
              ...state,
              journeys: state.journeys.filter(
                (j) => !adminIds.has(j.id) || j.id === state.activeJourneyId
              ),
              purchaseInterests: state.purchaseInterests.filter(
                (i) => !adminIds.has(i.journeyId) || i.journeyId === state.activeJourneyId
              ),
            }
          : state;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // Ignore quota errors on large local files
    }
  }, [state, hydrated]);

  const activeJourney = useMemo(() => {
    return (
      state.journeys.find((j) => j.id === state.activeJourneyId) || state.journeys[0]
    );
  }, [state.journeys, state.activeJourneyId]);

  const { journeys: uniqueJourneys, aliasMap } = useMemo(
    () => dedupeJourneys(state.journeys),
    [state.journeys]
  );

  const exposedInterests = useMemo(
    () =>
      state.purchaseInterests.map((item) => {
        const keeperId = aliasMap.get(item.journeyId);
        return keeperId ? { ...item, journeyId: keeperId } : item;
      }),
    [state.purchaseInterests, aliasMap]
  );

  const appendLog = (
    journey: ClientJourneyRecord,
    actorType: ActivityLog["actorType"],
    actorName: string,
    action: string,
    details?: string
  ): ActivityLog[] => {
    return [
      {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        actorType,
        actorName,
        action,
        details,
        createdAt: new Date().toISOString(),
      },
      ...journey.activityLogs,
    ].slice(0, 100);
  };

  const scheduleJourneySync = (journey: ClientJourneyRecord, immediate = false) => {
    if (!databaseMode) return;
    const hasIdentity = Boolean(
      journey.client.fullName.trim() ||
        journey.client.email.trim() ||
        journey.client.whatsapp.trim() ||
        journey.protocol
    );
    if (!hasIdentity) return;

    if (journeySyncTimerRef.current) {
      clearTimeout(journeySyncTimerRef.current);
      journeySyncTimerRef.current = null;
    }

    if (immediate) {
      postJson("/api/platform/journey", { journey }, "POST");
      return;
    }

    journeySyncTimerRef.current = setTimeout(() => {
      postJson("/api/platform/journey", { journey }, "POST");
    }, 900);
  };

  const updateActiveJourney: PlatformContextValue["updateActiveJourney"] = (
    updater,
    logAction
  ) => {
    setState((prev) => ({
      ...prev,
      journeys: prev.journeys.map((j) => {
        if (j.id !== prev.activeJourneyId) return j;
        const updated = updater(j);
        const now = new Date().toISOString();
        const nextJourney: ClientJourneyRecord = {
          ...updated,
          updatedAt: now,
          activityLogs: logAction
            ? appendLog(
                updated,
                "cliente",
                updated.client.fullName || "Cliente",
                logAction
              )
            : updated.activityLogs,
        };
        scheduleJourneySync(nextJourney, false);
        return nextJourney;
      }),
    }));
  };

  const goToStep = (stepNumber: number) => {
    const clamped = Math.max(1, Math.min(12, stepNumber));
    const from = activeJourney.currentStep;
    if (clamped > from) {
      track("etapa_concluida", { etapa: from, modalidade: activeJourney.financial.modality || undefined });
      if (from === 1) track("generate_lead");
    }
    updateActiveJourney((prev) => ({ ...prev, currentStep: clamped }));
  };

  const submitActiveJourney = (): string => {
    const protocol = activeJourney.protocol || generateProtocol();
    const now = new Date().toISOString();
    if (!activeJourney.submittedAt) {
      track("ficha_enviada", {
        modalidade: activeJourney.financial.modality || undefined,
        orcamento_terreno: activeJourney.land.maxBudget || undefined,
        currency: "BRL",
      });
    }
    setState((prev) => ({
      ...prev,
      journeys: prev.journeys.map((j) => {
        if (j.id !== prev.activeJourneyId) return j;
        const hasLand = j.land.ownershipStatus === "JA_POSSUI";
        const hasProjects = j.projects.hasProject === true && j.projects.files.length > 0;
        const nextJourney: ClientJourneyRecord = {
          ...j,
          protocol,
          submittedAt: j.submittedAt || now,
          updatedAt: now,
          currentStep: 10,
          technicalEvaluation: {
            ...j.technicalEvaluation,
            propertyEvalStatus: hasLand ? "em_analise_tecnica" : "aguardando_terreno",
            constructionEvalStatus: hasProjects ? "em_analise_tecnica" : "aguardando_projetos",
            updatedAt: now,
          },
          activityLogs: appendLog(
            j,
            "cliente",
            j.client.fullName || "Cliente",
            `Jornada enviada com protocolo ${protocol}`
          ),
        };
        scheduleJourneySync(nextJourney, true);
        return nextJourney;
      }),
    }));
    return protocol;
  };

  /**
   * Se a pessoa já entrou em contato antes (mesmo CPF/CNPJ, e-mail ou telefone),
   * reaproveita a jornada existente em vez de criar um lead duplicado.
   */
  const consolidateActiveJourney = () => {
    setState((prev) => {
      const current = prev.journeys.find((j) => j.id === prev.activeJourneyId);
      if (!current) return prev;
      const match = prev.journeys.find(
        (j) => j.id !== current.id && sameLead(j.client, current.client)
      );
      if (!match) return prev;

      const now = new Date().toISOString();
      const pick = <T,>(fresh: T | undefined, saved: T): T =>
        fresh !== undefined && fresh !== null && String(fresh).trim() !== "" ? fresh : saved;

      const mergedClient = {
        ...match.client,
        fullName: pick(current.client.fullName, match.client.fullName),
        email: pick(current.client.email, match.client.email),
        whatsapp: pick(current.client.whatsapp, match.client.whatsapp),
        document: pick(current.client.document, match.client.document ?? ""),
        constructionPurpose: pick(
          current.client.constructionPurpose,
          match.client.constructionPurpose ?? ""
        ),
      };

      return {
        ...prev,
        activeJourneyId: match.id,
        journeys: prev.journeys
          .filter((j) => j.id !== current.id)
          .map((j) =>
            j.id === match.id ? { ...j, client: mergedClient, updatedAt: now } : j
          ),
      };
    });
  };

  const resumeJourneyById = (journeyId: string) => {
    setState((prev) => {
      const target = prev.journeys.find((j) => j.id === journeyId);
      if (!target) return prev;
      const current = prev.journeys.find((j) => j.id === prev.activeJourneyId);
      // Remove rascunho vazio/incompleto se estava apenas começando a Etapa 01
      const shouldDropDraft =
        current &&
        current.id !== target.id &&
        !current.submittedAt &&
        current.currentStep === 1;
      return {
        ...prev,
        activeJourneyId: target.id,
        journeys: shouldDropDraft
          ? prev.journeys.filter((j) => j.id !== current.id)
          : prev.journeys,
      };
    });
  };

  const startNewJourney = () => {
    const fresh = createEmptyJourney();
    setState((prev) => ({
      ...prev,
      activeJourneyId: fresh.id,
      journeys: [fresh, ...prev.journeys],
    }));
  };

  const resumeJourneyByProtocol: PlatformContextValue["resumeJourneyByProtocol"] = async (
    protocolInput,
    contactInput
  ) => {
    const clean = protocolInput.trim().toUpperCase();
    const contact = contactInput.trim().toLowerCase();
    const digits = contact.replace(/\D/g, "");
    if (!clean || !contact) return false;

    const matchesContact = (j: ClientJourneyRecord) =>
      contact.includes("@")
        ? j.client.email.trim().toLowerCase() === contact
        : digits.length >= 8 && j.client.whatsapp.replace(/\D/g, "").endsWith(digits);

    const local = state.journeys.find(
      (j) => j.protocol?.toUpperCase() === clean && matchesContact(j)
    );
    if (local) {
      setState((prev) => ({ ...prev, activeJourneyId: local.id }));
      return true;
    }
    if (!databaseMode) return false;
    return resumeFromServer({ protocol: clean, contact: contactInput.trim() });
  };

  const resumeFromServer = async (body: Record<string, string>): Promise<boolean> => {
    try {
      const res = await fetch("/api/platform/journey/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) return false;
      const data = (await res.json()) as {
        ok?: boolean;
        journey?: ClientJourneyRecord;
        purchaseInterests?: PurchaseInterest[];
      };
      const found = data.journey;
      if (!data.ok || !found) return false;
      setState((prev) => ({
        ...prev,
        activeJourneyId: found.id,
        journeys: [found, ...prev.journeys.filter((j) => j.id !== found.id)],
        purchaseInterests: [
          ...(data.purchaseInterests || []),
          ...prev.purchaseInterests.filter((i) => i.journeyId !== found.id),
        ],
      }));
      return true;
    } catch {
      return false;
    }
  };

  const resumeJourneyByToken: PlatformContextValue["resumeJourneyByToken"] = async (token) =>
    token ? resumeFromServer({ token }) : false;

  const recordDevelopmentView = (developmentId: string) => {
    updateActiveJourney((prev) => {
      if (prev.land.viewedDevelopmentIds.includes(developmentId)) return prev;
      return {
        ...prev,
        land: {
          ...prev.land,
          viewedDevelopmentIds: [developmentId, ...prev.land.viewedDevelopmentIds],
        },
      };
    });
  };

  const toggleFavoriteLot = (lotId: string) => {
    updateActiveJourney((prev) => {
      const exists = prev.land.favoriteLotIds.includes(lotId);
      return {
        ...prev,
        land: {
          ...prev.land,
          favoriteLotIds: exists
            ? prev.land.favoriteLotIds.filter((id) => id !== lotId)
            : [...prev.land.favoriteLotIds, lotId],
        },
      };
    }, "Atualizou lotes favoritos");
  };

  const toggleFavoriteDevelopment = (developmentId: string) => {
    updateActiveJourney((prev) => {
      const exists = prev.land.favoriteDevelopmentIds.includes(developmentId);
      return {
        ...prev,
        land: {
          ...prev.land,
          favoriteDevelopmentIds: exists
            ? prev.land.favoriteDevelopmentIds.filter((id) => id !== developmentId)
            : [...prev.land.favoriteDevelopmentIds, developmentId],
        },
      };
    });
  };

  const createPurchaseInterest: PlatformContextValue["createPurchaseInterest"] = ({
    developmentId,
    lotId,
    interestType,
    notes,
  }) => {
    const dev = state.developments.find((d) => d.id === developmentId);
    const lot = lotId ? state.lots.find((l) => l.id === lotId) : undefined;
    const partner = dev?.partnerId
      ? state.realEstatePartners.find((p) => p.id === dev.partnerId)
      : undefined;
    const now = new Date().toISOString();

    track("interesse_terreno", {
      empreendimento: dev?.name,
      tipo_interesse: interestType,
      value: lot?.price ?? dev?.startingPrice ?? undefined,
      currency: "BRL",
    });

    const record: PurchaseInterest = {
      id: `int-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      journeyId: activeJourney.id,
      clientName: activeJourney.client.fullName || "Visitante da Jornada",
      clientPhone: activeJourney.client.whatsapp || "",
      clientEmail: activeJourney.client.email || "",
      developmentId,
      developmentName: dev?.name || "Empreendimento",
      lotId: lot?.id,
      lotLabel: lot ? `Quadra ${lot.block} / Lote ${lot.lotNumber}` : undefined,
      announcedPrice: lot?.price ?? dev?.startingPrice ?? null,
      interestType,
      partnerId: partner?.id,
      partnerName: partner?.name || dev?.commercialContactName || "Atendimento Imobiliário",
      status: "novo_interesse",
      notes,
      createdAt: now,
      updatedAt: now,
    };

    setState((prev) => ({
      ...prev,
      purchaseInterests: [record, ...prev.purchaseInterests],
      journeys: prev.journeys.map((j) => {
        if (j.id !== prev.activeJourneyId) return j;
        // Regra 6.10 / 19.7: interesse nunca marca terreno como adquirido!
        const nextOwnership =
          j.land.ownershipStatus === "JA_POSSUI" ? "JA_POSSUI" : "INTERESSE_CATALOGO";
        return {
          ...j,
          updatedAt: now,
          land: {
            ...j.land,
            ownershipStatus: nextOwnership,
          },
          activityLogs: appendLog(
            j,
            "cliente",
            j.client.fullName || "Cliente",
            `Registrou interesse em ${record.developmentName}${record.lotLabel ? ` (${record.lotLabel})` : ""}`
          ),
        };
      }),
    }));

    if (databaseMode) {
      const journeySnapshot = activeJourney;
      fetch("/api/platform/journey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ journey: journeySnapshot }),
      })
        .catch(() => null)
        .finally(() => {
          postJson("/api/platform/interests", { interest: record }, "POST");
        });
    }

    return record;
  };

  const loginAdmin: PlatformContextValue["loginAdmin"] = async (email, password, code) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      return { ok: false, error: "Informe e-mail e senha para acessar o painel." };
    }
    try {
      const res = await fetch("/api/admin/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail, password, code }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!res.ok || !data?.ok) {
        return { ok: false, error: data?.error || "Falha na autenticação." };
      }
      setAdminSession(buildAdminSession(cleanEmail));
      loadBootstrap();
      return { ok: true };
    } catch {
      return { ok: false, error: "Sem conexão com o servidor. Tente novamente." };
    }
  };

  const logoutAdmin = () => {
    fetch("/api/admin/session", { method: "DELETE" }).catch(() => {
      // silencioso
    });
    setAdminSession(null);
    // Remove da memória do navegador as fichas que só a sessão admin podia ver
    const adminIds = adminLoadedIdsRef.current;
    adminLoadedIdsRef.current = new Set();
    setState((prev) => ({
      ...prev,
      journeys: prev.journeys.filter((j) => !adminIds.has(j.id) || j.id === prev.activeJourneyId),
      purchaseInterests: prev.purchaseInterests.filter(
        (i) => !adminIds.has(i.journeyId) || i.journeyId === prev.activeJourneyId
      ),
    }));
  };

  const updateJourneyById: PlatformContextValue["updateJourneyById"] = (
    journeyId,
    updater,
    logAction
  ) => {
    setState((prev) => ({
      ...prev,
      journeys: prev.journeys.map((j) => {
        if (j.id !== journeyId) return j;
        const updated = updater(j);
        const now = new Date().toISOString();
        const nextJourney: ClientJourneyRecord = {
          ...updated,
          updatedAt: now,
          activityLogs: logAction
            ? appendLog(
                updated,
                "admin",
                adminSession?.name || "Equipe Administrativa",
                logAction
              )
            : updated.activityLogs,
        };
        if (databaseMode) {
          postJson("/api/platform/journey", { journey: nextJourney }, "POST");
        }
        return nextJourney;
      }),
    }));
  };

  const deleteJourneyById: PlatformContextValue["deleteJourneyById"] = (journeyId) => {
    setState((prev) => {
      const remaining = prev.journeys.filter((j) => j.id !== journeyId);
      const nextActiveId =
        prev.activeJourneyId === journeyId ? remaining[0]?.id || "" : prev.activeJourneyId;
      return {
        ...prev,
        journeys: remaining,
        activeJourneyId: nextActiveId,
        purchaseInterests: prev.purchaseInterests.filter((i) => i.journeyId !== journeyId),
      };
    });
    if (databaseMode) {
      postJson("/api/platform/journey", { journeyId }, "DELETE");
    }
  };

  const upsertRegion = (region: Region) => {
    setState((prev) => {
      const exists = prev.regions.some((r) => r.id === region.id);
      return {
        ...prev,
        regions: exists
          ? prev.regions.map((r) => (r.id === region.id ? region : r))
          : [...prev.regions, region],
      };
    });
    if (databaseMode) {
      postJson("/api/platform/catalog", { entity: "region", payload: region }, "POST");
    }
  };

  const deleteRegion = (regionId: string) => {
    setState((prev) => ({
      ...prev,
      regions: prev.regions.filter((r) => r.id !== regionId),
    }));
    if (databaseMode) {
      postJson("/api/platform/catalog", { entity: "region", id: regionId }, "DELETE");
    }
  };

  const upsertDevelopment = (dev: Development) => {
    const updatedDev: Development = {
      ...dev,
      lastCommercialUpdate: new Date().toISOString(),
    };
    setState((prev) => {
      const exists = prev.developments.some((d) => d.id === updatedDev.id);
      return {
        ...prev,
        developments: exists
          ? prev.developments.map((d) => (d.id === updatedDev.id ? updatedDev : d))
          : [updatedDev, ...prev.developments],
      };
    });
    if (databaseMode) {
      postJson("/api/platform/catalog", { entity: "development", payload: updatedDev }, "POST");
    }
  };

  const deleteDevelopment = (devId: string) => {
    setState((prev) => ({
      ...prev,
      developments: prev.developments.filter((d) => d.id !== devId),
      lots: prev.lots.filter((l) => l.developmentId !== devId),
    }));
    if (databaseMode) {
      postJson("/api/platform/catalog", { entity: "development", id: devId }, "DELETE");
    }
  };

  const upsertLot = (lot: Lot) => {
    const stamped: Lot = { ...lot, lastUpdatedAt: new Date().toISOString() };
    setState((prev) => {
      const exists = prev.lots.some((l) => l.id === stamped.id);
      const nextLots = exists
        ? prev.lots.map((l) => (l.id === stamped.id ? stamped : l))
        : [...prev.lots, stamped];

      // Atualiza automaticamente a data comercial e menor preço confirmado do empreendimento
      const devAvailableLots = nextLots.filter(
        (l) => l.developmentId === stamped.developmentId && l.availability === "disponivel"
      );
      const prices = devAvailableLots
        .map((l) => l.price)
        .filter((p): p is number => typeof p === "number" && p > 0);
      const areas = devAvailableLots.map((l) => l.areaM2).filter((a) => a > 0);

      return {
        ...prev,
        lots: nextLots,
        developments: prev.developments.map((d) => {
          if (d.id !== stamped.developmentId) return d;
          return {
            ...d,
            lastCommercialUpdate: stamped.lastUpdatedAt,
            priceConfirmed: prices.length > 0 ? true : d.priceConfirmed,
            startingPrice: prices.length > 0 ? Math.min(...prices) : d.startingPrice,
            minLotAreaM2: areas.length > 0 ? Math.min(...areas) : d.minLotAreaM2,
            maxLotAreaM2: areas.length > 0 ? Math.max(...areas) : d.maxLotAreaM2,
          };
        }),
      };
    });
    if (databaseMode) {
      postJson("/api/platform/catalog", { entity: "lot", payload: stamped }, "POST");
    }
  };

  const deleteLot = (lotId: string) => {
    setState((prev) => ({
      ...prev,
      lots: prev.lots.filter((l) => l.id !== lotId),
    }));
    if (databaseMode) {
      postJson("/api/platform/catalog", { entity: "lot", id: lotId }, "DELETE");
    }
  };

  const upsertRealEstatePartner = (partner: RealEstatePartner) => {
    setState((prev) => {
      const exists = prev.realEstatePartners.some((p) => p.id === partner.id);
      return {
        ...prev,
        realEstatePartners: exists
          ? prev.realEstatePartners.map((p) => (p.id === partner.id ? partner : p))
          : [partner, ...prev.realEstatePartners],
      };
    });
    if (databaseMode) {
      postJson(
        "/api/platform/catalog",
        { entity: "realEstatePartner", payload: partner },
        "POST"
      );
    }
  };

  const deleteRealEstatePartner = (id: string) => {
    setState((prev) => ({
      ...prev,
      realEstatePartners: prev.realEstatePartners.filter((p) => p.id !== id),
    }));
    if (databaseMode) {
      postJson("/api/platform/catalog", { entity: "realEstatePartner", id }, "DELETE");
    }
  };

  const upsertFinancialConsultant = (consultant: FinancialConsultant) => {
    setState((prev) => {
      const exists = prev.financialConsultants.some((c) => c.id === consultant.id);
      return {
        ...prev,
        financialConsultants: exists
          ? prev.financialConsultants.map((c) => (c.id === consultant.id ? consultant : c))
          : [...prev.financialConsultants, consultant],
      };
    });
    if (databaseMode) {
      postJson(
        "/api/platform/catalog",
        { entity: "financialConsultant", payload: consultant },
        "POST"
      );
    }
  };

  const deleteFinancialConsultant = (id: string) => {
    setState((prev) => ({
      ...prev,
      financialConsultants: prev.financialConsultants.filter((c) => c.id !== id),
    }));
    if (databaseMode) {
      postJson("/api/platform/catalog", { entity: "financialConsultant", id }, "DELETE");
    }
  };

  const upsertTechnicalPartner = (partner: TechnicalPartner) => {
    setState((prev) => {
      const exists = prev.technicalPartners.some((p) => p.id === partner.id);
      return {
        ...prev,
        technicalPartners: exists
          ? prev.technicalPartners.map((p) => (p.id === partner.id ? partner : p))
          : [...prev.technicalPartners, partner],
      };
    });
    if (databaseMode) {
      postJson(
        "/api/platform/catalog",
        { entity: "technicalPartner", payload: partner },
        "POST"
      );
    }
  };

  const deleteTechnicalPartner = (id: string) => {
    setState((prev) => ({
      ...prev,
      technicalPartners: prev.technicalPartners.filter((p) => p.id !== id),
    }));
    if (databaseMode) {
      postJson("/api/platform/catalog", { entity: "technicalPartner", id }, "DELETE");
    }
  };

  const updateInterestStatus: PlatformContextValue["updateInterestStatus"] = (
    interestId,
    status,
    partnerId,
    notes
  ) => {
    const now = new Date().toISOString();
    setState((prev) => ({
      ...prev,
      purchaseInterests: prev.purchaseInterests.map((item) => {
        if (item.id !== interestId) return item;
        const partner = partnerId
          ? prev.realEstatePartners.find((p) => p.id === partnerId)
          : undefined;
        return {
          ...item,
          status,
          partnerId: partnerId !== undefined ? partnerId : item.partnerId,
          partnerName: partner ? partner.name : item.partnerName,
          notes: notes !== undefined ? notes : item.notes,
          updatedAt: now,
        };
      }),
    }));
    if (databaseMode) {
      postJson(
        "/api/platform/interests",
        { interestId, status, partnerId, notes },
        "PATCH"
      );
    }
  };

  return (
    <PlatformContext.Provider
      value={{
        hydrated,
        databaseMode,
        activeJourney,
        journeys: uniqueJourneys,
        regions: state.regions,
        developments: state.developments,
        lots: state.lots,
        realEstatePartners: state.realEstatePartners,
        financialConsultants: state.financialConsultants,
        technicalPartners: state.technicalPartners,
        purchaseInterests: exposedInterests,
        adminSession,
        updateActiveJourney,
        goToStep,
        submitActiveJourney,
        startNewJourney,
        consolidateActiveJourney,
        resumeJourneyById,
        resumeJourneyByProtocol,
        resumeJourneyByToken,
        recordDevelopmentView,
        toggleFavoriteLot,
        toggleFavoriteDevelopment,
        createPurchaseInterest,
        loginAdmin,
        logoutAdmin,
        updateJourneyById,
        deleteJourneyById,
        upsertRegion,
        deleteRegion,
        upsertDevelopment,
        deleteDevelopment,
        upsertLot,
        deleteLot,
        upsertRealEstatePartner,
        deleteRealEstatePartner,
        upsertFinancialConsultant,
        deleteFinancialConsultant,
        upsertTechnicalPartner,
        deleteTechnicalPartner,
        updateInterestStatus,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
}

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) {
    throw new Error("usePlatform deve ser usado dentro de PlatformProvider.");
  }
  return ctx;
}
