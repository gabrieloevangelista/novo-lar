"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  Buildings,
  CheckCircle,
  Funnel,
  Globe,
  MapPin,
  Rows,
  SlidersHorizontal,
  SquaresFour,
  Star,
  WhatsappLogo,
} from "@phosphor-icons/react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { CustomSelect, Select } from "@/components/ui/CustomSelect";
import { DualRangeSlider } from "@/components/ui/DualRangeSlider";
import { usePlatform } from "@/context/PlatformContext";
import { getDevelopmentCover } from "@/lib/developmentCovers";
import { buildWhatsAppUrl } from "@/lib/integrations";
import { DEVELOPMENT_TYPE_LABELS, INFRASTRUCTURE_OPTIONS } from "@/lib/seedData";
import { LAND_STANDARD_LABELS, type LandStandard } from "@/lib/residentialCatalog";
import type { Development, DevelopmentType, RealEstatePartner } from "@/types/platform";

interface RemoteMeta {
  imageUrl: string | null;
  imageCandidates?: string[];
  googleRating: number | null;
  googleReviewsCount: number | null;
  googleMapsUrl: string;
}

const metaCache = new Map<string, RemoteMeta>();
const claimedOfficialImages = new Map<string, string>();

// Fila com limite de concorrência (máximo 4 requisições por vez) para nunca travar o servidor nem o navegador
const MAX_CONCURRENT_META_FETCHES = 4;
let activeMetaFetches = 0;
const pendingMetaQueue: Array<() => void> = [];

function enqueueMetaFetch<T>(task: () => Promise<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const run = () => {
      activeMetaFetches++;
      task()
        .then(resolve)
        .catch(reject)
        .finally(() => {
          activeMetaFetches--;
          const next = pendingMetaQueue.shift();
          if (next) next();
        });
    };
    if (activeMetaFetches < MAX_CONCURRENT_META_FETCHES) {
      run();
    } else {
      pendingMetaQueue.push(run);
    }
  });
}

const METRAGEM_PRESETS = [
  { id: "all", label: "Qualquer metragem", min: 0, max: Infinity },
  { id: "up-250", label: "Até 250 m²", min: 0, max: 250 },
  { id: "250-400", label: "250 a 400 m²", min: 250, max: 400 },
  { id: "400-600", label: "400 a 600 m²", min: 400, max: 600 },
  { id: "600-1000", label: "600 a 1.000 m²", min: 600, max: 1000 },
  { id: "over-1000", label: "Acima de 1.000 m²", min: 1000, max: Infinity },
];

function GoogleGIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.08 3.57-5.15 3.57-8.64Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3a7.17 7.17 0 0 1-10.67-3.77H1.4v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.39 14.32a7.21 7.21 0 0 1 0-4.64V6.59H1.4a12 12 0 0 0 0 10.82l3.99-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.4 6.59l3.99 3.09A7.16 7.16 0 0 1 12 4.75Z"
      />
    </svg>
  );
}

function GoogleRatingDisplay({
  rating,
  reviewsCount,
  googleMapsUrl,
}: {
  rating: number | null;
  reviewsCount: number | null;
  googleMapsUrl: string;
}) {
  const formattedRating = rating ? rating.toFixed(1).replace(".", ",") : null;

  return (
    <a
      href={googleMapsUrl}
      target="_blank"
      rel="noreferrer"
      title="Ver avaliações no Google Maps"
      aria-label={
        rating
          ? `Nota ${formattedRating} de 5 no Google Maps${reviewsCount ? ` (${reviewsCount} avaliações)` : ""}`
          : "Ver avaliações no Google Maps"
      }
      className="group inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 text-xs shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-all hover:border-[#182932]/30 hover:bg-slate-50/80"
    >
      <GoogleGIcon />
      {rating ? (
        <>
          <span className="font-semibold tabular-nums tracking-tight text-[var(--ink-primary)]">
            {formattedRating}
          </span>
          <span className="inline-flex items-center gap-0.5 text-amber-400" aria-hidden="true">
            {Array.from({ length: 5 }, (_, idx) => {
              const filled = idx + 1 <= Math.floor(rating);
              const partial = !filled && idx < rating && rating - idx >= 0.3;
              return (
                <Star
                  key={idx}
                  size={12}
                  weight={filled || partial ? "fill" : "regular"}
                  className={
                    filled
                      ? "text-amber-400"
                      : partial
                        ? "text-amber-300"
                        : "text-slate-300"
                  }
                />
              );
            })}
          </span>
          {reviewsCount ? (
            <span className="text-[11px] tabular-nums text-[var(--ink-muted)]">
              ({reviewsCount.toLocaleString("pt-BR")})
            </span>
          ) : null}
          <ArrowSquareOut
            size={12}
            className="text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#182932]"
            aria-hidden="true"
          />
        </>
      ) : (
        <>
          <Star size={12} weight="fill" className="text-amber-400" aria-hidden="true" />
          <span className="font-medium text-[var(--ink-secondary)]">Ver no Maps</span>
          <ArrowSquareOut
            size={12}
            className="text-slate-400 transition-colors group-hover:text-[#182932]"
            aria-hidden="true"
          />
        </>
      )}
    </a>
  );
}

function pickUniqueOfficialCandidate(devId: string, candidates: string[], startIdx: number): {
  url: string | null;
  nextIdx: number;
} {
  for (let i = startIdx; i < candidates.length; i++) {
    const candidate = candidates[i];
    if (!candidate) continue;
    const owner = claimedOfficialImages.get(candidate);
    if (!owner || owner === devId) {
      claimedOfficialImages.set(candidate, devId);
      return { url: candidate, nextIdx: i };
    }
  }
  return { url: null, nextIdx: candidates.length };
}

function LoteamentoItem({
  dev,
  partner,
  viewMode,
  onContactBroker,
  contacted,
}: {
  dev: Development;
  partner?: RealEstatePartner;
  viewMode: "grid" | "list";
  onContactBroker: (dev: Development) => void;
  contacted: boolean;
}) {
  const [meta, setMeta] = useState<RemoteMeta | null>(() => metaCache.get(dev.id) || null);
  const [candidateIdx, setCandidateIdx] = useState(0);
  const [isVisible, setIsVisible] = useState(() => metaCache.has(dev.id));
  const cardRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (isVisible) return;
    const node = cardRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "250px 0px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [isVisible]);

  useEffect(() => {
    if (!isVisible) return;
    if (metaCache.has(dev.id)) {
      setMeta(metaCache.get(dev.id)!);
      return;
    }
    let active = true;
    const params = new URLSearchParams({
      name: dev.name,
      slug: dev.slug,
      city: dev.city,
      state: dev.state,
      website: dev.website || "",
    });
    enqueueMetaFetch(() =>
      fetch(`/api/loteamento-meta?${params.toString()}`).then((res) =>
        res.ok ? (res.json() as Promise<RemoteMeta>) : null
      )
    )
      .then((data) => {
        if (!active || !data) return;
        metaCache.set(dev.id, data);
        setMeta(data);
      })
      .catch(() => {
        // fallback silencioso
      });
    return () => {
      active = false;
    };
  }, [isVisible, dev.id, dev.name, dev.slug, dev.city, dev.state, dev.website]);

  const officialCandidates = useMemo(() => {
    const list: string[] = [];
    const cover = dev.coverImageUrl || getDevelopmentCover(dev.slug)?.url;
    if (cover) list.push(cover);
    if (meta?.imageCandidates && meta.imageCandidates.length > 0) {
      for (const c of meta.imageCandidates) {
        if (!list.includes(c)) list.push(c);
      }
    } else if (meta?.imageUrl && !list.includes(meta.imageUrl)) {
      list.push(meta.imageUrl);
    }
    return list;
  }, [dev.coverImageUrl, dev.slug, meta]);

  // A posse da foto é pelo slug: o id muda quando o catálogo inicial é trocado pelo do banco.
  const picked = pickUniqueOfficialCandidate(dev.slug, officialCandidates, candidateIdx);
  const photoUrl = picked.url;

  const handleImageError = () => {
    if (photoUrl) {
      if (claimedOfficialImages.get(photoUrl) === dev.slug) {
        claimedOfficialImages.delete(photoUrl);
      }
      setCandidateIdx(picked.nextIdx + 1);
    }
  };

  // Rejeita automaticamente ícones pequenos ou imagens quadradas/verticais de logo (< 400x220)
  const handleImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.naturalWidth < 400 || img.naturalHeight < 220) {
      handleImageError();
    }
  };
  const rating = dev.googleRating ?? meta?.googleRating ?? null;
  const reviewsCount = dev.googleReviewsCount ?? meta?.googleReviewsCount ?? null;
  const googleMapsUrl =
    dev.googleMapsUrl ||
    meta?.googleMapsUrl ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${dev.name} ${dev.city} ${dev.state}`
    )}`;

  const isComingSoon = dev.commercialStatus === "em_breve";
  const isNew = Boolean(dev.isNew || dev.commercialStatus === "lancamento");
  const brokerWhatsapp = partner?.whatsapp || dev.commercialWhatsapp;
  const waUrl = buildWhatsAppUrl(
    brokerWhatsapp,
    `Olá! Tenho interesse no loteamento ${dev.name} (${dev.city}/${dev.state}) pela plataforma Novo Lar e gostaria de falar com o corretor responsável.`
  );

  const areaText = dev.minLotAreaM2
    ? dev.maxLotAreaM2 && dev.maxLotAreaM2 !== dev.minLotAreaM2
      ? `${dev.minLotAreaM2} a ${dev.maxLotAreaM2} m²`
      : `A partir de ${dev.minLotAreaM2} m²`
    : null;

  if (viewMode === "list") {
    return (
      <article
        ref={cardRef}
        className="flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-[var(--surface-canvas)] md:flex-row md:items-center"
      >
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <Link
            href={`/terrenos/${dev.slug}`}
            aria-label={`Ver fotos e detalhes de ${dev.name}`}
            className="revo-photo-wrap group/img relative h-20 w-28 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[#f2f6f8]"
          >
            {photoUrl ? (
              <img
                src={photoUrl}
                alt={dev.name}
                loading="lazy"
                referrerPolicy="no-referrer"
                onLoad={handleImageLoad}
                onError={handleImageError}
                className="revo-photo h-full w-full object-cover transition-transform duration-500 group-hover/img:scale-105"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[#182932]/55">
                <Buildings size={26} weight="duotone" aria-hidden="true" />
              </div>
            )}
          </Link>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {isComingSoon && (
                <span className="rounded bg-amber-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                  Em breve
                </span>
              )}
              {!isComingSoon && isNew && (
                <span className="rounded bg-[var(--accent-primary)] px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                  Novo
                </span>
              )}
              {dev.developerName && (
                <span className="inline-flex items-center gap-1 rounded bg-[#182932]/8 px-2 py-0.5 text-[10px] font-semibold text-[#182932]">
                  <Buildings size={11} weight="duotone" aria-hidden="true" />
                  {dev.developerName}
                </span>
              )}
              {dev.landStandard && (
                <span className="rounded bg-[var(--surface-subtle)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ink-secondary)]">
                  {LAND_STANDARD_LABELS[dev.landStandard]}
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-xs text-[var(--ink-secondary)]">
                <MapPin size={13} weight="fill" className="text-[var(--accent-primary)]" aria-hidden="true" />
                {dev.city}/{dev.state}
              </span>
              {areaText && (
                <span className="font-mono text-xs text-[var(--ink-muted)]">• {areaText}</span>
              )}
            </div>

            <h2 className="mt-1 truncate text-base font-bold text-[var(--ink-primary)]">
              <Link
                href={`/terrenos/${dev.slug}`}
                className="transition-colors hover:text-[var(--accent-primary)]"
              >
                {dev.name}
              </Link>
            </h2>

            <div className="mt-1.5 flex flex-wrap items-center gap-3">
              <GoogleRatingDisplay
                rating={rating}
                reviewsCount={reviewsCount}
                googleMapsUrl={googleMapsUrl}
              />

              {dev.website && (
                <a
                  href={dev.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  <Globe size={13} aria-hidden="true" />
                  <span>Site oficial</span>
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Link
            href={`/terrenos/${dev.slug}`}
            className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-[var(--border-strong)] bg-white px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
          >
            Ver fotos e detalhes
          </Link>
          {waUrl ? (
            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => onContactBroker(dev)}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
            >
              <WhatsappLogo size={16} weight="bold" aria-hidden="true" />
              <span>Falar com corretor</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => onContactBroker(dev)}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
            >
              {contacted ? (
                <>
                  <CheckCircle size={16} weight="fill" aria-hidden="true" />
                  <span>Solicitado</span>
                </>
              ) : (
                <span>Falar com corretor</span>
              )}
            </button>
          )}
        </div>
      </article>
    );
  }

  return (
    <article
      ref={cardRef}
      className="flex flex-col justify-between overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white transition-colors hover:border-[var(--border-strong)]"
    >
      <div>
        {/* Foto real do site oficial ou ícone minimalista quando não houver imagem */}
        <Link
          href={`/terrenos/${dev.slug}`}
          aria-label={`Ver fotos e detalhes de ${dev.name}`}
          className="revo-photo-wrap group/img relative block aspect-[16/10] w-full bg-gradient-to-br from-[#f3f6f8] to-[#e6eef1]"
        >
          {photoUrl ? (
            <img
              src={photoUrl}
              alt={dev.name}
              loading="lazy"
              referrerPolicy="no-referrer"
              onLoad={handleImageLoad}
              onError={handleImageError}
              className="revo-photo h-full w-full object-cover transition-transform duration-500 group-hover/img:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-4 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#d6e2e7] bg-white/90 text-[#182932] shadow-xs">
                <Buildings size={28} weight="duotone" aria-hidden="true" />
              </div>
              <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                {DEVELOPMENT_TYPE_LABELS[dev.developmentType]}
              </span>
            </div>
          )}

          {/* Labels NOVO / EM BREVE */}
          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {isComingSoon && (
              <span className="rounded-md bg-amber-600 px-2.5 py-1 text-[11px] font-bold uppercase text-white">
                Em breve
              </span>
            )}
            {!isComingSoon && isNew && (
              <span className="rounded-md bg-[var(--accent-primary)] px-2.5 py-1 text-[11px] font-bold uppercase text-white">
                Novo
              </span>
            )}
          </div>

          {dev.landStandard && (
            <span className="absolute top-3 right-3 rounded-md bg-white/95 px-2 py-1 text-[10px] font-bold text-[var(--ink-primary)] shadow-xs">
              {LAND_STANDARD_LABELS[dev.landStandard]}
            </span>
          )}
        </Link>

        <div className="p-4">
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
            <span className="inline-flex items-center gap-1">
              <MapPin size={13} weight="fill" className="text-[var(--accent-primary)]" aria-hidden="true" />
              {dev.city}, {dev.state}
            </span>

            {areaText && (
              <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                {areaText}
              </span>
            )}
          </div>

          <h2 className="mt-1.5 text-lg font-bold tracking-tight text-[var(--ink-primary)]">
            <Link
              href={`/terrenos/${dev.slug}`}
              className="transition-colors hover:text-[var(--accent-primary)]"
            >
              {dev.name}
            </Link>
          </h2>

          {dev.developerName && (
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#182932]/80">
              <Buildings size={13} weight="duotone" className="text-[var(--accent-primary)]" aria-hidden="true" />
              <span>Responsável: {dev.developerName}</span>
            </p>
          )}

          {/* Nota do Google + Site oficial */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
            <GoogleRatingDisplay
              rating={rating}
              reviewsCount={reviewsCount}
              googleMapsUrl={googleMapsUrl}
            />

            {dev.website && (
              <a
                href={dev.website}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                <Globe size={13} aria-hidden="true" />
                Site oficial
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Ações: ver galeria completa ou falar com corretor */}
      <div className="grid grid-cols-1 gap-2 border-t border-[var(--border-subtle)] p-4 pt-3">
        <Link
          href={`/terrenos/${dev.slug}`}
          className="flex min-h-[40px] w-full items-center justify-center rounded-lg border border-[var(--border-strong)] bg-white px-4 py-2 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
        >
          Ver fotos e detalhes
        </Link>
        {waUrl ? (
          <a
            href={waUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => onContactBroker(dev)}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            <WhatsappLogo size={17} weight="bold" aria-hidden="true" />
            <span>Falar com corretor responsável</span>
          </a>
        ) : (
          <button
            type="button"
            onClick={() => onContactBroker(dev)}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            {contacted ? (
              <>
                <CheckCircle size={17} weight="fill" aria-hidden="true" />
                <span>Contato solicitado ao corretor</span>
              </>
            ) : (
              <span>Falar com corretor responsável</span>
            )}
          </button>
        )}
      </div>
    </article>
  );
}

type QuickHighlight =
  | "todos"
  | "novos"
  | "em_breve"
  | "momentum"
  | "jhsf"
  | "cyrela"
  | "alphaville"
  | "senpar"
  | "moura_leite"
  | "swiss_park";

/** Padrão da paginação; o visitante pode trocar para uma das opções abaixo. */
const DEFAULT_ITEMS_PER_PAGE = 20;
const PAGE_SIZE_OPTIONS = [20, 50, 100, 200];

function matchesGroupFilter(dev: Development, group: QuickHighlight): boolean {
  const hay = `${dev.developerName} ${dev.name} ${dev.slug}`.toLowerCase();
  switch (group) {
    case "novos":
      return Boolean(dev.isNew || dev.commercialStatus === "lancamento");
    case "em_breve":
      return dev.commercialStatus === "em_breve";
    case "momentum":
      return hay.includes("momentum");
    case "jhsf":
      return hay.includes("jhsf") || hay.includes("boa vista");
    case "cyrela":
      return hay.includes("cyrela") || hay.includes("heritage riviera");
    case "alphaville":
      return hay.includes("alphaville") || hay.includes("tambore");
    case "senpar":
      return (
        hay.includes("senpar") ||
        hay.includes("terras de são josé") ||
        hay.includes("terras de sao jose") ||
        hay.includes("xapada") ||
        hay.includes("campos de santo")
      );
    case "moura_leite":
      return hay.includes("moura leite") || hay.includes("altavista");
    case "swiss_park":
      return hay.includes("swiss park");
    default:
      return true;
  }
}

function LoteamentosContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialRegion = searchParams.get("regiao") || "all";
  const initialCity = searchParams.get("cidade") || "all";

  const {
    regions,
    developments,
    realEstatePartners,
    activeJourney,
    createPurchaseInterest,
    updateActiveJourney,
    goToStep,
  } = usePlatform();

  // Estado dos filtros laterais completos + pílulas rápidas
  const [quickHighlight, setQuickHighlight] = useState<QuickHighlight>(
    initialRegion === "momentum"
      ? "momentum"
      : initialRegion === "alphaville-sp"
        ? "alphaville"
        : "todos"
  );
  const [selectedRegionSlug, setSelectedRegionSlug] = useState(
    initialRegion === "momentum" || initialRegion === "alphaville-sp"
      ? "all"
      : initialRegion
  );
  const [selectedCity, setSelectedCity] = useState(initialCity);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStandards, setSelectedStandards] = useState<LandStandard[]>([]);
  const [metragemPresetId, setMetragemPresetId] = useState("all");
  const [customMinArea, setCustomMinArea] = useState("");
  const [customMaxArea, setCustomMaxArea] = useState("");
  const [minGoogleRating, setMinGoogleRating] = useState<string>("0");
  const [devTypeFilter, setDevTypeFilter] = useState<DevelopmentType | "all">("all");
  const [selectedInfra, setSelectedInfra] = useState<string[]>([]);

  const [showFilters, setShowFilters] = useState(true);
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(DEFAULT_ITEMS_PER_PAGE);
  const [contactedIds, setContactedIds] = useState<string[]>([]);
  const listTopRef = useRef<HTMLDivElement | null>(null);

  // Desktop: a barra da Jornada fica em destaque no topo; quando sai da tela no scroll,
  // aparece uma versão compacta fixa no rodapé para o botão de seguir não se perder.
  // Some de novo quando o rodapé do site entra na tela, para não cobrir os links dele.
  const journeyBarRef = useRef<HTMLDivElement | null>(null);
  const [journeyBarScrolledPast, setJourneyBarScrolledPast] = useState(false);
  const [footerVisible, setFooterVisible] = useState(false);
  const journeyBarOut = journeyBarScrolledPast && !footerVisible;
  useEffect(() => {
    const el = journeyBarRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setJourneyBarScrolledPast(!entry.isIntersecting && entry.boundingClientRect.top < 0),
      { threshold: 0 }
    );
    observer.observe(el);
    const footer = document.querySelector("footer");
    const footerObserver = footer
      ? new IntersectionObserver(([entry]) => setFooterVisible(entry.isIntersecting), { threshold: 0 })
      : null;
    if (footer && footerObserver) footerObserver.observe(footer);
    return () => {
      observer.disconnect();
      footerObserver?.disconnect();
    };
  }, []);

  const activeRegions = useMemo(
    () => regions.filter((r) => r.active).sort((a, b) => a.displayOrder - b.displayOrder),
    [regions]
  );

  const toggleStandard = (std: LandStandard) => {
    setSelectedStandards((prev) =>
      prev.includes(std) ? prev.filter((s) => s !== std) : [...prev, std]
    );
  };

  const toggleInfra = (inf: string) => {
    setSelectedInfra((prev) =>
      prev.includes(inf) ? prev.filter((i) => i !== inf) : [...prev, inf]
    );
  };

  const availableCities = useMemo(() => {
    const cities = Array.from(
      new Set(developments.filter((d) => d.isActive).map((d) => d.city))
    );
    return cities.sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [developments]);

  const resetAllFilters = () => {
    setQuickHighlight("todos");
    setSelectedRegionSlug("all");
    setSelectedCity("all");
    setSearchQuery("");
    setSelectedStandards([]);
    setMetragemPresetId("all");
    setCustomMinArea("");
    setCustomMaxArea("");
    setMinGoogleRating("0");
    setDevTypeFilter("all");
    setSelectedInfra([]);
  };

  const filteredDevelopments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const preset = METRAGEM_PRESETS.find((m) => m.id === metragemPresetId) || METRAGEM_PRESETS[0];
    const minArea = customMinArea ? Number(customMinArea) : preset.min;
    const maxArea = customMaxArea ? Number(customMaxArea) : preset.max;
    const minRating = Number(minGoogleRating) || 0;

    return developments.filter((dev) => {
      if (!dev.isActive) return false;

      // Destaques rápidos e grupos/urbanizadoras
      if (quickHighlight !== "todos" && !matchesGroupFilter(dev, quickHighlight)) {
        return false;
      }

      // Região
      if (selectedRegionSlug !== "all") {
        const reg = regions.find((r) => r.slug === selectedRegionSlug);
        if (reg && dev.regionId !== reg.id) return false;
      }

      // Cidade
      if (selectedCity !== "all" && dev.city !== selectedCity) {
        return false;
      }

      // Busca por texto
      if (q) {
        const matchName = dev.name.toLowerCase().includes(q);
        const matchCity = dev.city.toLowerCase().includes(q);
        if (!matchName && !matchCity) return false;
      }

      // Padrão do loteamento
      if (selectedStandards.length > 0) {
        if (!dev.landStandard || !selectedStandards.includes(dev.landStandard)) {
          return false;
        }
      }

      // Metragem (verifica sobreposição de faixa do loteamento com o filtro)
      if (minArea > 0 || maxArea < Infinity) {
        const devMin = dev.minLotAreaM2;
        // Sem metragem máxima, o card mostra "A partir de": a faixa fica aberta para cima.
        const devMax = dev.maxLotAreaM2 ?? (devMin === null ? null : Infinity);
        if (devMin === null || devMax === null) return false;
        if (devMax < minArea || devMin > maxArea) return false;
      }

      // Nota mínima no Google
      if (minRating > 0) {
        if (!dev.googleRating || dev.googleRating < minRating) return false;
      }

      // Tipo de empreendimento
      if (devTypeFilter !== "all" && dev.developmentType !== devTypeFilter) {
        return false;
      }

      // Infraestrutura
      if (selectedInfra.length > 0) {
        const hasAll = selectedInfra.every((inf) => dev.infrastructure.includes(inf));
        if (!hasAll) return false;
      }

      return true;
    });
  }, [
    developments,
    regions,
    quickHighlight,
    selectedRegionSlug,
    selectedCity,
    searchQuery,
    selectedStandards,
    metragemPresetId,
    customMinArea,
    customMaxArea,
    minGoogleRating,
    devTypeFilter,
    selectedInfra,
  ]);

  // Volta para a página 1 sempre que qualquer filtro mudar
  useEffect(() => {
    setCurrentPage(1);
  }, [
    quickHighlight,
    selectedRegionSlug,
    selectedCity,
    searchQuery,
    selectedStandards,
    metragemPresetId,
    customMinArea,
    customMaxArea,
    minGoogleRating,
    devTypeFilter,
    selectedInfra,
    itemsPerPage,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredDevelopments.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const pageStartIndex = (safePage - 1) * itemsPerPage;
  const paginatedDevelopments = filteredDevelopments.slice(
    pageStartIndex,
    pageStartIndex + itemsPerPage
  );

  const goToPage = (page: number) => {
    const clamped = Math.max(1, Math.min(totalPages, page));
    setCurrentPage(clamped);
    listTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleContactBroker = (dev: Development) => {
    createPurchaseInterest({
      developmentId: dev.id,
      interestType: "falar_consultor",
    });
    setContactedIds((prev) => (prev.includes(dev.id) ? prev : [...prev, dev.id]));
  };

  const activeDevs = useMemo(
    () => developments.filter((d) => d.isActive),
    [developments]
  );

  const allQuickFilterButtons: Array<{
    id: QuickHighlight;
    label: string;
    count?: number;
    tone?: "default" | "accent" | "amber";
  }> = [
    { id: "todos", label: "Todos", count: activeDevs.length, tone: "default" },
    {
      id: "novos",
      label: "Novos",
      count: activeDevs.filter((d) => matchesGroupFilter(d, "novos")).length,
      tone: "accent",
    },
    {
      id: "em_breve",
      label: "Em breve",
      count: activeDevs.filter((d) => matchesGroupFilter(d, "em_breve")).length,
      tone: "amber",
    },
    {
      id: "momentum",
      label: "Momentum",
      count: activeDevs.filter((d) => matchesGroupFilter(d, "momentum")).length,
    },
    {
      id: "jhsf",
      label: "JHSF",
      count: activeDevs.filter((d) => matchesGroupFilter(d, "jhsf")).length,
    },
    {
      id: "cyrela",
      label: "Cyrela",
      count: activeDevs.filter((d) => matchesGroupFilter(d, "cyrela")).length,
    },
    {
      id: "alphaville",
      label: "Alphaville",
      count: activeDevs.filter((d) => matchesGroupFilter(d, "alphaville")).length,
    },
    {
      id: "senpar",
      label: "Terras de São José (Senpar)",
      count: activeDevs.filter((d) => matchesGroupFilter(d, "senpar")).length,
    },
    {
      id: "moura_leite",
      label: "Moura Leite",
      count: activeDevs.filter((d) => matchesGroupFilter(d, "moura_leite")).length,
    },
    {
      id: "swiss_park",
      label: "Swiss Park",
      count: activeDevs.filter((d) => matchesGroupFilter(d, "swiss_park")).length,
    },
  ];
  const quickFilterButtons = allQuickFilterButtons.filter(
    (btn) => btn.id === "todos" || (btn.count ?? 0) > 0
  );

  const goToProjectsStep = () => {
    if (!activeJourney.land.ownershipStatus) {
      updateActiveJourney((prev) => ({
        ...prev,
        land: { ...prev.land, ownershipStatus: "EM_BUSCA_DE_TERRENO" },
      }));
    }
    goToStep(4);
    router.push("/jornada");
  };

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--surface-canvas)]">
      <AppHeader />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-8 pb-28 sm:px-6 lg:px-8 lg:pb-8">
        {/* Retorno rápido para a Jornada: no celular fica fixo no rodapé, acima da tab bar.
            No desktop fica em destaque no topo e vira uma barra compacta fixa no rodapé ao rolar. */}
        <div
          ref={journeyBarRef}
          className="fixed inset-x-3 bottom-[calc(var(--tabbar-offset)+0.5rem)] z-30 grid grid-cols-2 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-white/95 p-2 shadow-[0_10px_30px_-12px_rgba(24,41,50,0.35)] backdrop-blur lg:static lg:mb-8 lg:flex lg:items-center lg:justify-between lg:gap-6 lg:rounded-2xl lg:border-[#182932]/15 lg:bg-white lg:px-6 lg:py-5 lg:shadow-[0_12px_32px_-18px_rgba(24,41,50,0.35)] lg:backdrop-blur-none"
        >
          <Link
            href="/jornada"
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3 text-xs font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-primary)] lg:min-h-[48px] lg:gap-2 lg:px-4 lg:text-sm"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span className="lg:hidden">
              Mapa (Etapa {String(activeJourney.currentStep).padStart(2, "0")})
            </span>
            <span className="hidden lg:inline">
              Voltar ao Mapa da Jornada (Etapa {String(activeJourney.currentStep).padStart(2, "0")})
            </span>
          </Link>

          <div className="contents lg:flex lg:items-center lg:gap-4">
            <p className="hidden text-sm text-[var(--ink-secondary)] xl:block">
              Escolheu o loteamento ou ainda está pesquisando? Você pode seguir.
            </p>
            <button
              type="button"
              onClick={goToProjectsStep}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#182932] px-3 text-xs font-semibold text-white hover:bg-[#22394a] lg:min-h-[48px] lg:px-6 lg:text-sm"
            >
              <span className="lg:hidden">Seguir para Etapa 04</span>
              <span className="hidden lg:inline">Seguir para Etapa 04 (Projetos)</span>
              <ArrowRight size={16} aria-hidden="true" className="hidden lg:inline" />
            </button>
          </div>
        </div>

        {/* Versão compacta (só desktop), fixa no rodapé enquanto a barra do topo está fora da tela */}
        <div
          aria-hidden={!journeyBarOut}
          className={`fixed bottom-5 left-1/2 z-30 hidden -translate-x-1/2 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-white/95 p-1.5 shadow-[0_12px_32px_-12px_rgba(24,41,50,0.45)] backdrop-blur transition-all duration-200 lg:flex ${
            journeyBarOut ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
          }`}
        >
          <Link
            href="/jornada"
            tabIndex={journeyBarOut ? 0 : -1}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:bg-[#f1f4f5]"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Mapa (Etapa {String(activeJourney.currentStep).padStart(2, "0")})
          </Link>
          <button
            type="button"
            tabIndex={journeyBarOut ? 0 : -1}
            onClick={goToProjectsStep}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#182932] px-4 py-2 text-xs font-semibold text-white hover:bg-[#22394a]"
          >
            Seguir para Etapa 04
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>

        {/* Cabeçalho + Destaques rápidos */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
            Loteamentos
          </h1>
          <p className="mt-1.5 text-sm text-[var(--ink-secondary)]">
            Filtre pelo padrão do loteamento e metragem, veja a nota no Google e fale direto com o
            corretor responsável.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            {quickFilterButtons.map((btn) => {
              const active = quickHighlight === btn.id;
              const activeCls =
                btn.tone === "amber"
                  ? "border-amber-600 bg-amber-600 text-white"
                  : btn.tone === "default"
                    ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-white"
                    : "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white";
              const idleCls =
                btn.tone === "amber"
                  ? "border-[var(--border-subtle)] bg-white text-amber-800 hover:border-amber-600"
                  : "border-[var(--border-subtle)] bg-white text-[var(--ink-primary)] hover:border-[var(--accent-primary)]";

              return (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setQuickHighlight(btn.id)}
                  className={`min-h-[38px] rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active ? activeCls : idleCls
                  }`}
                >
                  {btn.label}
                  {typeof btn.count === "number" ? ` (${btn.count})` : ""}
                </button>
              );
            })}
          </div>
        </div>

        {/* Barra de controles: Toggle Filtros Laterais + Contador + Grade / Lista */}
        <div
          ref={listTopRef}
          className="mb-6 flex scroll-mt-20 flex-wrap items-center justify-between gap-3 border-y border-[var(--border-subtle)] py-3"
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowFilters((v) => !v)}
              aria-expanded={showFilters}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                showFilters
                  ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                  : "border-[var(--border-strong)] bg-white text-[var(--ink-primary)]"
              }`}
            >
              <SlidersHorizontal size={15} aria-hidden="true" />
              <span>{showFilters ? "Ocultar filtros" : "Mostrar filtros"}</span>
            </button>
            <span className="text-xs font-medium text-[var(--ink-secondary)]">
              {filteredDevelopments.length === 0
                ? "0 loteamentos"
                : `Mostrando ${pageStartIndex + 1} a ${Math.min(
                    pageStartIndex + itemsPerPage,
                    filteredDevelopments.length
                  )} de ${filteredDevelopments.length} ${
                    filteredDevelopments.length === 1 ? "loteamento" : "loteamentos"
                  }`}
            </span>
            {filteredDevelopments.length > DEFAULT_ITEMS_PER_PAGE && (
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
                <span>Exibir</span>
                <Select
                  value={itemsPerPage}
                  onChange={(e) => setItemsPerPage(Number(e.target.value))}
                  aria-label="Loteamentos por página"
                  className="min-h-[36px] rounded-lg border border-[var(--border-strong)] bg-white px-2.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </Select>
                <span>por página</span>
              </label>
            )}
          </div>

          <div
            role="group"
            aria-label="Modo de visualização"
            className="inline-flex overflow-hidden rounded-lg border border-[var(--border-strong)] bg-white"
          >
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-pressed={viewMode === "grid"}
              className={`inline-flex min-h-[40px] items-center gap-1.5 px-3.5 py-2 text-xs font-semibold transition-colors ${
                viewMode === "grid"
                  ? "bg-[var(--ink-primary)] text-white"
                  : "text-[var(--ink-secondary)] hover:bg-[var(--surface-canvas)]"
              }`}
            >
              <SquaresFour size={15} aria-hidden="true" />
              <span>Grade</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-pressed={viewMode === "list"}
              className={`inline-flex min-h-[40px] items-center gap-1.5 border-l border-[var(--border-subtle)] px-3.5 py-2 text-xs font-semibold transition-colors ${
                viewMode === "list"
                  ? "bg-[var(--ink-primary)] text-white"
                  : "text-[var(--ink-secondary)] hover:bg-[var(--surface-canvas)]"
              }`}
            >
              <Rows size={15} aria-hidden="true" />
              <span>Lista</span>
            </button>
          </div>
        </div>

        {/* Layout principal: Filtro Lateral Sticky + Vitrine Paginada */}
        <div className="grid grid-cols-1 items-start gap-7 lg:grid-cols-12">
          {showFilters && (
            <aside
              aria-label="Filtros completos de loteamentos"
              className="lg:sticky lg:top-20 lg:col-span-3 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:pr-1"
            >
              <div className="space-y-5 rounded-xl border border-[var(--border-subtle)] bg-white p-5">
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-[var(--ink-primary)]">
                    <Funnel size={16} weight="bold" aria-hidden="true" />
                    <span>Filtros</span>
                  </div>
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                  >
                    Limpar tudo
                  </button>
                </div>

                {/* Busca por nome ou cidade */}
                <div>
                  <label htmlFor="side-search" className="mb-1.5 block text-xs font-bold text-[var(--ink-primary)]">
                    Nome ou cidade
                  </label>
                  <input
                    id="side-search"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Ex: Ninho Verde, Itu, Atibaia..."
                    className="w-full rounded-lg border border-[var(--border-strong)] bg-white px-3 py-2 text-xs"
                  />
                </div>

                {/* Padrão do Loteamento */}
                <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
                  <p className="text-xs font-bold text-[var(--ink-primary)]">
                    Padrão do loteamento
                  </p>
                  <div className="space-y-1.5">
                    {(Object.keys(LAND_STANDARD_LABELS) as LandStandard[]).map((std) => {
                      const checked = selectedStandards.includes(std);
                      return (
                        <label
                          key={std}
                          className="flex items-center gap-2.5 text-xs text-[var(--ink-secondary)]"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleStandard(std)}
                            className="h-4 w-4 rounded accent-[var(--accent-primary)]"
                          />
                          <span className={checked ? "font-semibold text-[var(--ink-primary)]" : ""}>
                            {LAND_STANDARD_LABELS[std]}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Metragem do Lote (Slider duplo + presets) */}
                <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
                  <CustomSelect
                    label="Metragem do lote"
                    value={metragemPresetId}
                    onChange={(val) => {
                      setMetragemPresetId(val);
                      const chosen = METRAGEM_PRESETS.find((m) => m.id === val);
                      if (!chosen || chosen.id === "all") {
                        setCustomMinArea("");
                        setCustomMaxArea("");
                      } else {
                        setCustomMinArea(chosen.min > 0 ? String(chosen.min) : "");
                        setCustomMaxArea(
                          Number.isFinite(chosen.max) ? String(chosen.max) : ""
                        );
                      }
                    }}
                    options={METRAGEM_PRESETS.map((m) => ({
                      value: m.id,
                      label: m.label,
                    }))}
                  />

                  <div className="pt-1">
                    <p className="mb-2 text-[11px] font-medium text-[var(--ink-muted)]">
                      Ajuste fino (mínimo e máximo)
                    </p>
                    <DualRangeSlider
                      min={0}
                      max={3500}
                      step={50}
                      minValue={customMinArea ? Number(customMinArea) : 0}
                      maxValue={customMaxArea ? Math.min(3500, Number(customMaxArea)) : 3500}
                      ariaLabelMin="Metragem mínima em m²"
                      ariaLabelMax="Metragem máxima em m²"
                      onChange={(nextMin, nextMax) => {
                        setMetragemPresetId("all");
                        setCustomMinArea(nextMin > 0 ? String(nextMin) : "");
                        setCustomMaxArea(nextMax < 3500 ? String(nextMax) : "");
                      }}
                    />
                  </div>
                </div>

                {/* Região e Cidade */}
                <div className="space-y-3 border-t border-[var(--border-subtle)] pt-4">
                  <CustomSelect
                    label="Cidade"
                    value={selectedCity}
                    onChange={setSelectedCity}
                    options={[
                      { value: "all", label: "Todas as cidades" },
                      ...availableCities.map((city) => ({ value: city, label: city })),
                    ]}
                  />

                  <CustomSelect
                    label="Região"
                    value={selectedRegionSlug}
                    onChange={setSelectedRegionSlug}
                    options={[
                      { value: "all", label: "Todas as regiões" },
                      ...activeRegions.map((reg) => ({ value: reg.slug, label: reg.name })),
                    ]}
                  />
                </div>

                {/* Nota no Google */}
                <div className="border-t border-[var(--border-subtle)] pt-4">
                  <CustomSelect
                    label="Nota mínima no Google"
                    value={minGoogleRating}
                    onChange={setMinGoogleRating}
                    options={[
                      { value: "0", label: "Qualquer avaliação" },
                      { value: "4.5", label: "4.5 ou mais ★" },
                      { value: "4.7", label: "4.7 ou mais ★" },
                      { value: "4.8", label: "4.8 ou mais ★" },
                    ]}
                  />
                </div>

                {/* Tipo de Empreendimento */}
                <div className="border-t border-[var(--border-subtle)] pt-4">
                  <CustomSelect
                    label="Tipo de loteamento"
                    value={devTypeFilter}
                    onChange={(val) => setDevTypeFilter(val as DevelopmentType | "all")}
                    options={[
                      { value: "all", label: "Todos os tipos" },
                      ...Object.entries(DEVELOPMENT_TYPE_LABELS).map(([k, label]) => ({
                        value: k,
                        label,
                      })),
                    ]}
                  />
                </div>

                {/* Infraestrutura */}
                <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
                  <p className="text-xs font-bold text-[var(--ink-primary)]">
                    Infraestrutura
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {INFRASTRUCTURE_OPTIONS.map((inf) => {
                      const active = selectedInfra.includes(inf);
                      return (
                        <button
                          key={inf}
                          type="button"
                          onClick={() => toggleInfra(inf)}
                          aria-pressed={active}
                          className={`rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                            active
                              ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                              : "border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--ink-secondary)]"
                          }`}
                        >
                          {inf}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </aside>
          )}

          {/* Vitrine de Loteamentos */}
          <div className={showFilters ? "lg:col-span-9" : "lg:col-span-12"}>
            {filteredDevelopments.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-white p-8 text-center">
                <p className="text-sm font-bold text-[var(--ink-primary)]">
                  Nenhum loteamento encontrado com os filtros selecionados.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-3 rounded-lg border border-[var(--border-strong)] px-4 py-2 text-xs font-semibold text-[var(--ink-primary)]"
                >
                  Limpar todos os filtros
                </button>
              </div>
            ) : viewMode === "list" ? (
              <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white">
                {paginatedDevelopments.map((dev) => {
                  const partner = dev.partnerId
                    ? realEstatePartners.find((p) => p.id === dev.partnerId)
                    : undefined;
                  return (
                    <LoteamentoItem
                      key={dev.id}
                      dev={dev}
                      partner={partner}
                      viewMode="list"
                      onContactBroker={handleContactBroker}
                      contacted={contactedIds.includes(dev.id)}
                    />
                  );
                })}
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 gap-5 sm:grid-cols-2 ${
                  showFilters ? "xl:grid-cols-3" : "lg:grid-cols-3 xl:grid-cols-4"
                }`}
              >
                {paginatedDevelopments.map((dev) => {
                  const partner = dev.partnerId
                    ? realEstatePartners.find((p) => p.id === dev.partnerId)
                    : undefined;
                  return (
                    <LoteamentoItem
                      key={dev.id}
                      dev={dev}
                      partner={partner}
                      viewMode="grid"
                      onContactBroker={handleContactBroker}
                      contacted={contactedIds.includes(dev.id)}
                    />
                  );
                })}
              </div>
            )}

            {/* Paginação */}
            {filteredDevelopments.length > itemsPerPage && (
              <nav
                aria-label="Paginação de loteamentos"
                className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-white px-4 py-3"
              >
                <span className="text-xs text-[var(--ink-muted)]">
                  Página <strong className="font-mono text-[var(--ink-primary)]">{safePage}</strong>{" "}
                  de <strong className="font-mono text-[var(--ink-primary)]">{totalPages}</strong>
                </span>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => goToPage(safePage - 1)}
                    className="min-h-[36px] rounded-lg border border-[var(--border-strong)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-canvas)] disabled:opacity-40"
                  >
                    Anterior
                  </button>

                  {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => {
                    const isCurrent = pageNum === safePage;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => goToPage(pageNum)}
                        aria-current={isCurrent ? "page" : undefined}
                        className={`flex h-9 w-9 items-center justify-center rounded-lg border font-mono text-xs font-semibold transition-colors ${
                          isCurrent
                            ? "border-[#182932] bg-[#182932] text-white"
                            : "border-[var(--border-subtle)] bg-white text-[var(--ink-secondary)] hover:border-[#182932]"
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => goToPage(safePage + 1)}
                    className="min-h-[36px] rounded-lg border border-[var(--border-strong)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-canvas)] disabled:opacity-40"
                  >
                    Próxima
                  </button>
                </div>
              </nav>
            )}
          </div>
        </div>
      </main>

      <AppFooter />
    </div>
  );
}

export default function TerrenosPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[100dvh] bg-[var(--surface-canvas)] p-8 text-sm text-[var(--ink-secondary)]">
          Carregando loteamentos...
        </div>
      }
    >
      <LoteamentosContent />
    </Suspense>
  );
}
