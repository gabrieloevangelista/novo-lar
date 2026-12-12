"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowSquareOut,
  Buildings,
  CalendarCheck,
  CaretLeft,
  CaretRight,
  CheckCircle,
  ChatCircleDots,
  Globe,
  Heart,
  Images,
  Info,
  MagnifyingGlassPlus,
  MapPin,
  Star,
  WhatsappLogo,
  X,
} from "@phosphor-icons/react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { usePlatform } from "@/context/PlatformContext";
import { getDevelopmentCover } from "@/lib/developmentCovers";
import {
  COMMERCIAL_STATUS_LABELS,
  DEVELOPMENT_TYPE_LABELS,
  LOT_AVAILABILITY_LABELS,
} from "@/lib/seedData";
import { LAND_STANDARD_LABELS } from "@/lib/residentialCatalog";
import { buildWhatsAppUrl, formatCurrencyBRL, formatDateBR } from "@/lib/integrations";
import type { InterestType } from "@/types/platform";

interface RemoteDetailMeta {
  imageUrl: string | null;
  imageCandidates?: string[];
  googleRating: number | null;
  googleReviewsCount: number | null;
  googleMapsUrl: string;
  formattedAddress?: string | null;
}

function GoogleGIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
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

export default function DevelopmentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = String(params?.slug || "");

  const {
    developments,
    lots,
    realEstatePartners,
    activeJourney,
    recordDevelopmentView,
    toggleFavoriteLot,
    createPurchaseInterest,
    goToStep,
  } = usePlatform();

  const dev = developments.find((d) => d.slug === slug && d.isActive);
  const [selectedLotId, setSelectedLotId] = useState<string>("");
  const [interestSubmitted, setInterestSubmitted] = useState<{
    type: InterestType;
    partnerWhatsapp?: string;
  } | null>(null);

  const [remoteMeta, setRemoteMeta] = useState<RemoteDetailMeta | null>(null);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [failedPhotos, setFailedPhotos] = useState<string[]>([]);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (dev) {
      recordDevelopmentView(dev.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dev?.id]);

  // Busca galeria completa de fotos reais + nota e link oficial do Google Places
  useEffect(() => {
    if (!dev) return;
    let active = true;
    setLoadingPhotos(true);
    setFailedPhotos([]);
    setActivePhotoIndex(0);

    const search = new URLSearchParams({
      name: dev.name,
      slug: dev.slug,
      city: dev.city,
      state: dev.state,
      website: dev.website || "",
    });

    fetch(`/api/loteamento-meta?${search.toString()}`)
      .then((res) => (res.ok ? (res.json() as Promise<RemoteDetailMeta>) : null))
      .then((data) => {
        if (!active) return;
        if (data) setRemoteMeta(data);
      })
      .catch(() => {
        // fallback silencioso
      })
      .finally(() => {
        if (active) setLoadingPhotos(false);
      });

    return () => {
      active = false;
    };
  }, [dev?.id, dev?.name, dev?.slug, dev?.city, dev?.state, dev?.website]);

  // Lista consolidada de fotos válidas (capa + galeria manual + todas as fotos do Google Places)
  const galleryPhotos = useMemo(() => {
    if (!dev) return [];
    const list: string[] = [];
    const pushUnique = (url?: string | null) => {
      if (!url) return;
      if (failedPhotos.includes(url)) return;
      if (!list.includes(url)) list.push(url);
    };

    pushUnique(dev.coverImageUrl || getDevelopmentCover(dev.slug)?.url);
    for (const img of dev.galleryImages) {
      pushUnique(img);
    }
    if (remoteMeta?.imageCandidates && remoteMeta.imageCandidates.length > 0) {
      for (const img of remoteMeta.imageCandidates) {
        pushUnique(img);
      }
    } else {
      pushUnique(remoteMeta?.imageUrl);
    }
    return list;
  }, [dev, remoteMeta, failedPhotos]);

  const safePhotoIndex =
    galleryPhotos.length > 0 ? Math.min(activePhotoIndex, galleryPhotos.length - 1) : 0;
  const activePhotoUrl = galleryPhotos[safePhotoIndex] || null;

  // Mantém a miniatura ativa visível no carrossel horizontal
  useEffect(() => {
    const activeThumb = thumbRefs.current[safePhotoIndex];
    if (activeThumb) {
      activeThumb.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }, [safePhotoIndex]);

  const scrollCarousel = (direction: "prev" | "next") => {
    const container = carouselRef.current;
    if (!container) return;
    const step = Math.max(220, Math.round(container.clientWidth * 0.72));
    container.scrollBy({
      left: direction === "next" ? step : -step,
      behavior: "smooth",
    });
  };

  const markPhotoFailed = (url: string) => {
    setFailedPhotos((prev) => (prev.includes(url) ? prev : [...prev, url]));
  };

  const handlePhotoLoad = (url: string, e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.naturalWidth < 360 || img.naturalHeight < 200) {
      markPhotoFailed(url);
    }
  };

  // Atalhos de teclado no lightbox
  useEffect(() => {
    if (!lightboxOpen || galleryPhotos.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight") {
        setActivePhotoIndex((prev) => (prev + 1) % galleryPhotos.length);
      }
      if (e.key === "ArrowLeft") {
        setActivePhotoIndex((prev) => (prev - 1 + galleryPhotos.length) % galleryPhotos.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxOpen, galleryPhotos.length]);

  if (!dev) {
    return (
      <div className="min-h-[100dvh] bg-[var(--surface-canvas)]">
        <AppHeader />
        <main className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-[var(--ink-primary)]">
            Empreendimento não encontrado
          </h1>
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">
            O empreendimento solicitado não está ativo ou foi removido do catálogo.
          </p>
          <Link
            href="/terrenos"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--accent-primary)] px-6 py-2.5 text-sm font-semibold text-white"
          >
            Voltar ao catálogo
          </Link>
        </main>
      </div>
    );
  }

  // Regra 18.3: Nunca mostrar lotes vendidos ou indisponíveis como disponíveis
  const visibleLots = lots.filter(
    (l) => l.developmentId === dev.id && l.availability !== "indisponivel"
  );
  const partner = dev.partnerId
    ? realEstatePartners.find((p) => p.id === dev.partnerId)
    : undefined;

  const handleInterestAction = (interestType: InterestType) => {
    createPurchaseInterest({
      developmentId: dev.id,
      lotId: selectedLotId || undefined,
      interestType,
    });
    setInterestSubmitted({
      type: interestType,
      partnerWhatsapp: partner?.whatsapp || dev.commercialWhatsapp,
    });
  };

  const rating = dev.googleRating ?? remoteMeta?.googleRating ?? null;
  const reviewsCount = dev.googleReviewsCount ?? remoteMeta?.googleReviewsCount ?? null;
  const formattedRating = rating ? rating.toFixed(1).replace(".", ",") : null;

  const mapQuery = encodeURIComponent(
    dev.latitude && dev.longitude
      ? `${dev.latitude},${dev.longitude}`
      : `${dev.name}, ${dev.city}, ${dev.state}, Brasil`
  );
  const googleMapsUrl =
    dev.googleMapsUrl ||
    remoteMeta?.googleMapsUrl ||
    `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;

  const areaText = dev.minLotAreaM2
    ? dev.maxLotAreaM2 && dev.maxLotAreaM2 !== dev.minLotAreaM2
      ? `${dev.minLotAreaM2} a ${dev.maxLotAreaM2} m²`
      : `A partir de ${dev.minLotAreaM2} m²`
    : null;

  const displayAddress = remoteMeta?.formattedAddress || dev.address;

  return (
    <div className="min-h-[100dvh] bg-[var(--surface-canvas)]">
      <AppHeader />

      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/terrenos"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-primary)]"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Voltar ao catálogo de terrenos
          </Link>

          <Link
            href="/jornada"
            className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
          >
            Ir para a Jornada
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Coluna principal */}
          <div className="space-y-8 lg:col-span-8">
            {/* Cabeçalho e Galeria completa (Google Places + Fotos oficiais) */}
            <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)]">
              <div className="revo-photo-wrap group relative aspect-[16/9] w-full bg-gradient-to-br from-[#f3f6f8] to-[#e6eef1]">
                {activePhotoUrl ? (
                  <>
                    <img
                      src={activePhotoUrl}
                      alt={`${dev.name}, foto ${safePhotoIndex + 1}`}
                      referrerPolicy="no-referrer"
                      onLoad={(e) => handlePhotoLoad(activePhotoUrl, e)}
                      onError={() => markPhotoFailed(activePhotoUrl)}
                      onClick={() => setLightboxOpen(true)}
                      className="revo-photo h-full w-full cursor-zoom-in object-cover"
                    />

                    {/* Contador de fotos + botão ampliar */}
                    <div className="absolute right-3 bottom-3 z-10 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setLightboxOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#182932]/85 px-3 py-1.5 text-[11px] font-medium text-white backdrop-blur-sm transition hover:bg-[#182932]"
                      >
                        <MagnifyingGlassPlus size={14} aria-hidden="true" />
                        <span>
                          {galleryPhotos.length > 1
                            ? `Foto ${safePhotoIndex + 1} de ${galleryPhotos.length}`
                            : "Ampliar foto"}
                        </span>
                      </button>
                    </div>

                    {/* Navegação rápida na foto principal */}
                    {galleryPhotos.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setActivePhotoIndex(
                              (prev) => (prev - 1 + galleryPhotos.length) % galleryPhotos.length
                            )
                          }
                          aria-label="Foto anterior"
                          className="absolute top-1/2 left-3 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#182932] shadow-sm transition hover:bg-white"
                        >
                          <CaretLeft size={18} weight="bold" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setActivePhotoIndex((prev) => (prev + 1) % galleryPhotos.length)
                          }
                          aria-label="Próxima foto"
                          className="absolute top-1/2 right-3 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#182932] shadow-sm transition hover:bg-white"
                        >
                          <CaretRight size={18} weight="bold" aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </>
                ) : loadingPhotos ? (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-6 text-center text-[var(--ink-muted)]">
                    <div className="h-10 w-10 animate-pulse rounded-2xl bg-[#182932]/10" />
                    <p className="text-xs font-medium text-[var(--ink-secondary)]">
                      Carregando galeria de fotos reais...
                    </p>
                  </div>
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2.5 px-6 text-center text-[var(--ink-muted)]">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#d6e2e7] bg-white/90 text-[#182932]">
                      <Buildings size={28} weight="duotone" aria-hidden="true" />
                    </div>
                    <p className="text-sm font-semibold text-[var(--ink-primary)]">{dev.name}</p>
                    <p className="text-xs">
                      Nenhuma foto pública disponível no momento para este empreendimento.
                    </p>
                  </div>
                )}
              </div>

              {/* Carrossel horizontal (slide em linha única) de todas as fotos reais do empreendimento */}
              {galleryPhotos.length > 1 && (
                <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-canvas)]/60 p-3">
                  <div className="mb-2 flex items-center justify-between gap-2 px-0.5 text-[11px] text-[var(--ink-muted)]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
                      <Images size={14} aria-hidden="true" />
                      Galeria do empreendimento ({galleryPhotos.length} fotos)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => scrollCarousel("prev")}
                        aria-label="Rolar carrossel para esquerda"
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-white text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                      >
                        <CaretLeft size={14} weight="bold" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => scrollCarousel("next")}
                        aria-label="Rolar carrossel para direita"
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-white text-[var(--ink-primary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]"
                      >
                        <CaretRight size={14} weight="bold" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <div
                    ref={carouselRef}
                    className="flex flex-nowrap gap-2.5 overflow-x-auto pb-1.5 scroll-smooth snap-x snap-mandatory"
                  >
                    {galleryPhotos.map((imgUrl, idx) => {
                      const isCurrent = idx === safePhotoIndex;
                      return (
                        <button
                          key={imgUrl}
                          ref={(el) => {
                            thumbRefs.current[idx] = el;
                          }}
                          type="button"
                          onClick={() => setActivePhotoIndex(idx)}
                          aria-label={`Ver foto ${idx + 1} de ${dev.name}`}
                          className={`revo-photo-wrap relative aspect-[4/3] w-28 shrink-0 snap-start overflow-hidden rounded-lg border-2 transition-all sm:w-32 md:w-36 ${
                            isCurrent
                              ? "border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20"
                              : "border-transparent opacity-75 hover:opacity-100"
                          }`}
                        >
                          <img
                            src={imgUrl}
                            alt={`${dev.name}, miniatura ${idx + 1}`}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            onLoad={(e) => handlePhotoLoad(imgUrl, e)}
                            onError={() => markPhotoFailed(imgUrl)}
                            className="revo-photo h-full w-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="p-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[var(--ink-primary)] px-2.5 py-1 text-xs font-semibold text-white">
                    {COMMERCIAL_STATUS_LABELS[dev.commercialStatus]}
                  </span>
                  <span className="rounded-md bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)]">
                    {DEVELOPMENT_TYPE_LABELS[dev.developmentType]}
                  </span>
                  {dev.landStandard && (
                    <span className="rounded-md border border-[var(--border-subtle)] bg-white px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)]">
                      {LAND_STANDARD_LABELS[dev.landStandard]}
                    </span>
                  )}
                  {areaText && (
                    <span className="rounded-md bg-[var(--surface-subtle)] px-2.5 py-1 font-mono text-xs text-[var(--ink-secondary)]">
                      Lotes {areaText}
                    </span>
                  )}
                </div>

                <h1 className="mt-3 text-2xl tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                  {dev.name}
                </h1>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[var(--ink-secondary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={15} weight="fill" className="text-[var(--accent-primary)]" aria-hidden="true" />
                    {dev.city}, {dev.state}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#182932]/8 px-2.5 py-0.5 font-semibold text-[#182932]">
                    <Buildings size={13} weight="duotone" aria-hidden="true" />
                    Responsável: {dev.developerName}
                  </span>
                  <span>Atualizado em {formatDateBR(dev.lastCommercialUpdate)}</span>
                </div>

                {/* Avaliação Google Maps + Site oficial */}
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <a
                    href={googleMapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="group inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white px-3.5 py-1.5 text-xs shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-all hover:border-[#182932]/30 hover:bg-slate-50/80"
                  >
                    <GoogleGIcon />
                    {rating ? (
                      <>
                        <span className="font-semibold tabular-nums text-[var(--ink-primary)]">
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
                            ({reviewsCount.toLocaleString("pt-BR")} avaliações)
                          </span>
                        ) : null}
                      </>
                    ) : (
                      <span className="font-medium text-[var(--ink-secondary)]">
                        Ver no Google Maps
                      </span>
                    )}
                    <ArrowSquareOut
                      size={12}
                      className="text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#182932]"
                      aria-hidden="true"
                    />
                  </a>

                  {dev.website && (
                    <a
                      href={dev.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-white px-3.5 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition hover:border-[var(--accent-primary)] hover:text-[var(--ink-primary)]"
                    >
                      <Globe size={14} aria-hidden="true" />
                      <span>Site oficial</span>
                      <ArrowSquareOut size={12} aria-hidden="true" />
                    </a>
                  )}
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {dev.description}
                </p>
              </div>
            </div>

            {/* Seleção de Lotes Individuais (Seção 6.7) */}
            <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg text-[var(--ink-primary)]">
                    Lotes e Unidades
                  </h2>
                  <p className="text-xs text-[var(--ink-secondary)]">
                    Selecione um lote disponível para favoritar ou vincular à sua solicitação de atendimento.
                  </p>
                </div>
                {dev.masterplanUrl && (
                  <a
                    href={dev.masterplanUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-[var(--accent-primary)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-primary)]"
                  >
                    Ver planta do loteamento
                  </a>
                )}
              </div>

              {visibleLots.length === 0 ? (
                <div className="mt-4 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-canvas)] p-5 text-xs text-[var(--ink-secondary)]">
                  Unidades individuais ainda não publicadas para este empreendimento. Utilize os
                  botões de atendimento ao lado para receber a tabela vigente diretamente do
                  responsável comercial.
                </div>
              ) : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] text-[var(--ink-muted)]">
                        <th className="py-2.5 pr-3">Seleção</th>
                        <th className="py-2.5 px-2">Quadra / Lote</th>
                        <th className="py-2.5 px-2">Área</th>
                        <th className="py-2.5 px-2">Dimensões</th>
                        <th className="py-2.5 px-2">Topografia</th>
                        <th className="py-2.5 px-2">Valor</th>
                        <th className="py-2.5 px-2">Status</th>
                        <th className="py-2.5 pl-2">Fav</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {visibleLots.map((lot) => {
                        const isAvail = lot.availability === "disponivel";
                        const isFav = activeJourney.land.favoriteLotIds.includes(lot.id);
                        return (
                          <tr key={lot.id} className={!isAvail ? "opacity-60" : ""}>
                            <td className="py-3 pr-3">
                              <input
                                type="radio"
                                name="selected-lot"
                                disabled={!isAvail}
                                checked={selectedLotId === lot.id}
                                onChange={() => setSelectedLotId(lot.id)}
                                aria-label={`Selecionar Quadra ${lot.block} Lote ${lot.lotNumber}`}
                                className="h-4 w-4 accent-[var(--accent-primary)]"
                              />
                            </td>
                            <td className="py-3 px-2 font-bold text-[var(--ink-primary)]">
                              Q-{lot.block} / L-{lot.lotNumber}
                            </td>
                            <td className="py-3 px-2 font-mono">{lot.areaM2} m²</td>
                            <td className="py-3 px-2">
                              {lot.frontM && lot.depthM
                                ? `${lot.frontM}m x ${lot.depthM}m`
                                : "Sob consulta"}
                            </td>
                            <td className="py-3 px-2">{lot.topography}</td>
                            <td className="py-3 px-2 font-semibold">
                              {formatCurrencyBRL(lot.price)}
                            </td>
                            <td className="py-3 px-2">
                              <span
                                className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                                  lot.availability === "disponivel"
                                    ? "bg-[var(--status-done-bg)] text-[var(--status-done)]"
                                    : lot.availability === "reservado"
                                      ? "bg-amber-100 text-amber-800"
                                      : "bg-slate-200 text-slate-600"
                                }`}
                              >
                                {LOT_AVAILABILITY_LABELS[lot.availability]}
                              </span>
                            </td>
                            <td className="py-3 pl-2">
                              <button
                                type="button"
                                onClick={() => toggleFavoriteLot(lot.id)}
                                aria-label="Favoritar lote"
                                className="p-1 text-[var(--ink-secondary)] hover:text-red-600"
                              >
                                <Heart
                                  size={16}
                                  weight={isFav ? "fill" : "regular"}
                                  className={isFav ? "text-red-600" : ""}
                                  aria-hidden="true"
                                />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Infraestrutura e Localização */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6">
                <h2 className="text-base text-[var(--ink-primary)]">
                  Infraestrutura e Lazer
                </h2>
                <ul className="mt-3 grid grid-cols-2 gap-2 text-xs text-[var(--ink-secondary)]">
                  {dev.infrastructure.map((inf) => (
                    <li key={inf} className="flex items-center gap-1.5">
                      <CheckCircle size={14} weight="fill" className="shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                      <span>{inf}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6">
                <h2 className="text-base text-[var(--ink-primary)]">
                  Localização e Acessos
                </h2>
                <p className="mt-2 text-xs text-[var(--ink-secondary)]">{displayAddress}</p>
                {dev.highwayAccess.length > 0 && (
                  <p className="mt-2 text-xs text-[var(--ink-secondary)]">
                    <strong>Acessos rodoviários:</strong> {dev.highwayAccess.join(", ")}
                  </p>
                )}
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                >
                  <MapPin size={15} aria-hidden="true" />
                  Abrir no Google Maps
                  <ArrowSquareOut size={13} aria-hidden="true" />
                </a>
              </section>
            </div>
          </div>

          {/* Coluna lateral: Condições Comerciais e 3 Ações de Interesse */}
          <aside className="space-y-5 lg:col-span-4">
            <div className="sticky top-24 space-y-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6">
              <div>
                <p className="font-mono text-xs font-semibold uppercase text-[var(--ink-muted)]">
                  Condições Comerciais
                </p>
                <p className="mt-1 text-2xl font-bold text-[var(--ink-primary)]">
                  {dev.priceConfirmed && dev.startingPrice
                    ? `A partir de ${formatCurrencyBRL(dev.startingPrice)}`
                    : "Valores sob consulta"}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {dev.paymentSummary}
                </p>
                <p className="mt-2 text-[11px] text-[var(--ink-muted)]">
                  Responsável comercial: {partner?.name || dev.commercialContactName}
                </p>
              </div>

              <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
                <button
                  type="button"
                  onClick={() => handleInterestAction("mais_informacoes")}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-bold uppercase text-white hover:bg-[var(--accent-hover)]"
                >
                  <Info size={16} weight="bold" aria-hidden="true" />
                  QUERO MAIS INFORMAÇÕES
                </button>

                <button
                  type="button"
                  onClick={() => handleInterestAction("agendar_visita")}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--ink-primary)] px-4 py-2.5 text-xs font-bold uppercase text-white hover:bg-black"
                >
                  <CalendarCheck size={16} weight="bold" aria-hidden="true" />
                  QUERO AGENDAR UMA VISITA
                </button>

                <button
                  type="button"
                  onClick={() => handleInterestAction("falar_consultor")}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-white px-4 py-2.5 text-xs font-bold uppercase text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                >
                  <ChatCircleDots size={16} weight="bold" aria-hidden="true" />
                  QUERO FALAR COM UM CONSULTOR
                </button>
              </div>

              {interestSubmitted && (
                <div
                  role="status"
                  className="space-y-3 rounded-xl border border-[#b7dec9] bg-[var(--accent-soft)] p-4 text-xs text-[var(--ink-primary)]"
                >
                  <div className="flex items-start gap-2">
                    <CheckCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                    <p className="leading-relaxed">
                      <strong>Recebemos seu interesse!</strong> Agora você pode conversar com um
                      profissional para conhecer melhor este terreno e verificar as condições de
                      compra.
                    </p>
                  </div>

                  {buildWhatsAppUrl(
                    interestSubmitted.partnerWhatsapp,
                    `Olá! Demonstrei interesse no empreendimento ${dev.name} pela plataforma Novo Lar.`
                  ) && (
                    <a
                      href={
                        buildWhatsAppUrl(
                          interestSubmitted.partnerWhatsapp,
                          `Olá! Demonstrei interesse no empreendimento ${dev.name} pela plataforma Novo Lar.`
                        ) || "#"
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-primary)] px-3 py-2 font-semibold text-white"
                    >
                      <WhatsappLogo size={16} weight="bold" aria-hidden="true" />
                      Conversar pelo WhatsApp
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      goToStep(4);
                      router.push("/jornada");
                    }}
                    className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--accent-primary)] bg-white px-3 py-2 font-semibold text-[var(--accent-primary)]"
                  >
                    <span>Continuar jornada para Etapa 04</span>
                    <ArrowRight size={14} weight="bold" aria-hidden="true" />
                  </button>
                </div>
              )}

              <p className="text-[11px] leading-relaxed text-[var(--ink-muted)]">
                Nota: A plataforma não realiza cobrança nem venda direta de lotes. A negociação
                comercial é conduzida diretamente pelo responsável credenciado do empreendimento.
              </p>
            </div>
          </aside>
        </div>
      </main>

      {/* Lightbox fullscreen para visualizar todas as fotos em alta resolução */}
      {lightboxOpen && activePhotoUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Galeria de fotos de ${dev.name}`}
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0f1b22]/92 p-4 backdrop-blur-sm"
        >
          <div
            className="relative flex max-h-[85dvh] w-full max-w-5xl flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex w-full items-center justify-between text-xs text-white/80">
              <span>
                {dev.name} • Foto {safePhotoIndex + 1} de {galleryPhotos.length}
              </span>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                aria-label="Fechar galeria"
                className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-white transition hover:bg-white/20"
              >
                <X size={15} weight="bold" aria-hidden="true" />
                <span>Fechar</span>
              </button>
            </div>

            <div className="relative flex w-full items-center justify-center">
              <img
                src={activePhotoUrl}
                alt={`${dev.name}, foto ampliada ${safePhotoIndex + 1}`}
                referrerPolicy="no-referrer"
                className="max-h-[72dvh] max-w-full rounded-xl object-contain shadow-2xl"
              />

              {galleryPhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActivePhotoIndex(
                        (prev) => (prev - 1 + galleryPhotos.length) % galleryPhotos.length
                      )
                    }
                    aria-label="Foto anterior"
                    className="absolute left-2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#182932] shadow-md transition hover:bg-white"
                  >
                    <CaretLeft size={20} weight="bold" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActivePhotoIndex((prev) => (prev + 1) % galleryPhotos.length)
                    }
                    aria-label="Próxima foto"
                    className="absolute right-2 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-[#182932] shadow-md transition hover:bg-white"
                  >
                    <CaretRight size={20} weight="bold" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <AppFooter />
    </div>
  );
}
