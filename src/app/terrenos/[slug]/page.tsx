"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Buildings,
  CalendarCheck,
  CheckCircle,
  ChatCircleDots,
  Heart,
  Info,
  MapPin,
  WhatsappLogo,
} from "@phosphor-icons/react";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { usePlatform } from "@/context/PlatformContext";
import {
  COMMERCIAL_STATUS_LABELS,
  DEVELOPMENT_TYPE_LABELS,
  LOT_AVAILABILITY_LABELS,
} from "@/lib/seedData";
import { buildWhatsAppUrl, formatCurrencyBRL, formatDateBR } from "@/lib/integrations";
import type { InterestType } from "@/types/platform";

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

  const dev = developments.find((d) => d.slug === slug);
  const [selectedLotId, setSelectedLotId] = useState<string>("");
  const [interestSubmitted, setInterestSubmitted] = useState<{
    type: InterestType;
    partnerWhatsapp?: string;
  } | null>(null);

  useEffect(() => {
    if (dev) {
      recordDevelopmentView(dev.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dev?.id]);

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

  const mapQuery = encodeURIComponent(
    dev.latitude && dev.longitude
      ? `${dev.latitude},${dev.longitude}`
      : `${dev.name}, ${dev.city}, ${dev.state}, Brasil`
  );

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
            Ir para o Mapa da Jornada
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Coluna principal */}
          <div className="space-y-8 lg:col-span-8">
            {/* Cabeçalho e Galeria */}
            <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)]">
              <div className="aspect-[16/9] w-full bg-[var(--surface-subtle)]">
                {dev.coverImageUrl ? (
                  <img
                    src={dev.coverImageUrl}
                    alt={`Imagem principal de ${dev.name}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-6 text-center text-[var(--ink-muted)]">
                    <Buildings size={48} weight="duotone" aria-hidden="true" />
                    <p className="text-sm font-semibold text-[var(--ink-primary)]">{dev.name}</p>
                    <p className="text-xs">
                      Galeria de fotos reais, imagens aéreas e vídeos gerenciados no Painel Imobiliário.
                    </p>
                  </div>
                )}
              </div>

              {dev.galleryImages.length > 0 && (
                <div className="grid grid-cols-3 gap-2 border-t border-[var(--border-subtle)] p-3 sm:grid-cols-4">
                  {dev.galleryImages.map((imgUrl, idx) => (
                    <img
                      key={idx}
                      src={imgUrl}
                      alt={`${dev.name} - foto ${idx + 1}`}
                      className="aspect-[4/3] w-full rounded-lg object-cover"
                    />
                  ))}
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
                </div>

                <h1 className="mt-3 text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
                  {dev.name}
                </h1>

                <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-[var(--ink-secondary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={15} weight="fill" className="text-[var(--accent-primary)]" aria-hidden="true" />
                    {dev.city}, {dev.state}
                  </span>
                  <span>Loteadora / Responsável: {dev.developerName}</span>
                  <span>Última atualização: {formatDateBR(dev.lastCommercialUpdate)}</span>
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
                  <h2 className="text-lg font-bold text-[var(--ink-primary)]">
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
                <h2 className="text-base font-bold text-[var(--ink-primary)]">
                  Infraestrutura e Lazer
                </h2>
                <ul className="mt-3 grid grid-cols-2 gap-2 text-xs text-[var(--ink-secondary)]">
                  {dev.infrastructure.map((inf) => (
                    <li key={inf} className="flex items-center gap-1.5">
                      <CheckCircle size={14} weight="fill" className="text-[var(--accent-primary)]" aria-hidden="true" />
                      <span>{inf}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6">
                <h2 className="text-base font-bold text-[var(--ink-primary)]">
                  Localização e Acessos
                </h2>
                <p className="mt-2 text-xs text-[var(--ink-secondary)]">{dev.address}</p>
                {dev.highwayAccess.length > 0 && (
                  <p className="mt-2 text-xs text-[var(--ink-secondary)]">
                    <strong>Acessos rodoviários:</strong> {dev.highwayAccess.join(", ")}
                  </p>
                )}
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] px-3.5 py-2 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-primary)]"
                >
                  <MapPin size={15} aria-hidden="true" />
                  Abrir no mapa interativo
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
      <AppFooter />
    </div>
  );
}
