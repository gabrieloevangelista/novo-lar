"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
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
import { isSupabaseConfigured } from "@/lib/supabase";

const STORAGE_KEY = "lar-dos-sonhos:platform-v1";
const ADMIN_SESSION_KEY = "lar-dos-sonhos:admin-session-v1";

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

interface PlatformContextValue {
  hydrated: boolean;
  supabaseMode: boolean;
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
  resumeJourneyByProtocol: (protocol: string) => boolean;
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
  loginAdmin: (email: string, password: string) => { ok: boolean; error?: string };
  logoutAdmin: () => void;

  // Admin journey management
  updateJourneyById: (
    journeyId: string,
    updater: (prev: ClientJourneyRecord) => ClientJourneyRecord,
    logAction?: string
  ) => void;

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
  const [adminSession, setAdminSession] = useState<AdminSession | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        if (parsed.journeys && parsed.journeys.length > 0) {
          const savedDevs = parsed.developments || [];
          const savedDevIds = new Set(savedDevs.map((d) => d.id));
          const savedRegs = parsed.regions || [];
          const seedRegIds = new Set(INITIAL_REGIONS.map((r) => r.id));
          const customRegs = savedRegs.filter(
            (r) => !seedRegIds.has(r.id) && r.id !== "reg-outras"
          );
          const mergedRegions = [...INITIAL_REGIONS, ...customRegs];

          const mergedDevs = [
            ...savedDevs.map((d) => {
              const seedMatch = INITIAL_DEVELOPMENTS.find((s) => s.id === d.id);
              if (seedMatch) {
                return {
                  ...d,
                  regionId: seedMatch.regionId,
                  website: d.website || seedMatch.website,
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
            ...INITIAL_DEVELOPMENTS.filter((s) => !savedDevIds.has(s.id)),
          ];

          setState((prev) => ({
            ...prev,
            ...parsed,
            regions: mergedRegions,
            developments: mergedDevs.length ? mergedDevs : INITIAL_DEVELOPMENTS,
          }));
        }
      }
      const rawAdmin = window.localStorage.getItem(ADMIN_SESSION_KEY);
      if (rawAdmin) {
        setAdminSession(JSON.parse(rawAdmin) as AdminSession);
      }
    } catch {
      // Fallback to default state if storage is unavailable
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors on large local files
    }
  }, [state, hydrated]);

  const activeJourney = useMemo(() => {
    return (
      state.journeys.find((j) => j.id === state.activeJourneyId) || state.journeys[0]
    );
  }, [state.journeys, state.activeJourneyId]);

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
        return {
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
      }),
    }));
  };

  const goToStep = (stepNumber: number) => {
    const clamped = Math.max(1, Math.min(13, stepNumber));
    updateActiveJourney((prev) => ({ ...prev, currentStep: clamped }));
  };

  const submitActiveJourney = (): string => {
    const protocol = activeJourney.protocol || generateProtocol();
    const now = new Date().toISOString();
    updateActiveJourney((prev) => {
      const hasLand = prev.land.ownershipStatus === "JA_POSSUI";
      const hasProjects = prev.projects.hasProject === true && prev.projects.files.length > 0;
      return {
        ...prev,
        protocol,
        submittedAt: prev.submittedAt || now,
        currentStep: 10,
        technicalEvaluation: {
          ...prev.technicalEvaluation,
          propertyEvalStatus: hasLand ? "em_analise_tecnica" : "aguardando_terreno",
          constructionEvalStatus: hasProjects ? "em_analise_tecnica" : "aguardando_projetos",
          updatedAt: now,
        },
      };
    }, `Jornada enviada com protocolo ${protocol}`);
    return protocol;
  };

  const startNewJourney = () => {
    const fresh = createEmptyJourney();
    setState((prev) => ({
      ...prev,
      activeJourneyId: fresh.id,
      journeys: [fresh, ...prev.journeys],
    }));
  };

  const resumeJourneyByProtocol = (protocolInput: string): boolean => {
    const clean = protocolInput.trim().toUpperCase();
    const found = state.journeys.find(
      (j) =>
        j.protocol?.toUpperCase() === clean ||
        j.client.email.trim().toUpperCase() === clean
    );
    if (!found) return false;
    setState((prev) => ({ ...prev, activeJourneyId: found.id }));
    return true;
  };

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

    return record;
  };

  const loginAdmin: PlatformContextValue["loginAdmin"] = (email, password) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password.trim()) {
      return { ok: false, error: "Informe e-mail e senha para acessar o painel." };
    }
    if (password.trim().length < 6) {
      return { ok: false, error: "A senha deve ter pelo menos 6 caracteres." };
    }
    const session: AdminSession = {
      email: cleanEmail,
      name: cleanEmail.split("@")[0].replace(/[._-]/g, " "),
      loggedInAt: new Date().toISOString(),
    };
    setAdminSession(session);
    try {
      window.localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
    } catch {
      // ignore
    }
    return { ok: true };
  };

  const logoutAdmin = () => {
    setAdminSession(null);
    try {
      window.localStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // ignore
    }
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
        return {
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
      }),
    }));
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
  };

  const deleteRegion = (regionId: string) => {
    setState((prev) => ({
      ...prev,
      regions: prev.regions.filter((r) => r.id !== regionId),
    }));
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
  };

  const deleteDevelopment = (devId: string) => {
    setState((prev) => ({
      ...prev,
      developments: prev.developments.filter((d) => d.id !== devId),
      lots: prev.lots.filter((l) => l.developmentId !== devId),
    }));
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
  };

  const deleteLot = (lotId: string) => {
    setState((prev) => ({
      ...prev,
      lots: prev.lots.filter((l) => l.id !== lotId),
    }));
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
  };

  const deleteRealEstatePartner = (id: string) => {
    setState((prev) => ({
      ...prev,
      realEstatePartners: prev.realEstatePartners.filter((p) => p.id !== id),
    }));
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
  };

  const deleteFinancialConsultant = (id: string) => {
    setState((prev) => ({
      ...prev,
      financialConsultants: prev.financialConsultants.filter((c) => c.id !== id),
    }));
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
  };

  const deleteTechnicalPartner = (id: string) => {
    setState((prev) => ({
      ...prev,
      technicalPartners: prev.technicalPartners.filter((p) => p.id !== id),
    }));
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
  };

  return (
    <PlatformContext.Provider
      value={{
        hydrated,
        supabaseMode: isSupabaseConfigured,
        activeJourney,
        journeys: state.journeys,
        regions: state.regions,
        developments: state.developments,
        lots: state.lots,
        realEstatePartners: state.realEstatePartners,
        financialConsultants: state.financialConsultants,
        technicalPartners: state.technicalPartners,
        purchaseInterests: state.purchaseInterests,
        adminSession,
        updateActiveJourney,
        goToStep,
        submitActiveJourney,
        startNewJourney,
        resumeJourneyByProtocol,
        recordDevelopmentView,
        toggleFavoriteLot,
        toggleFavoriteDevelopment,
        createPurchaseInterest,
        loginAdmin,
        logoutAdmin,
        updateJourneyById,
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
