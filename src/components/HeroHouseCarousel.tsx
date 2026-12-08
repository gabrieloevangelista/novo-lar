"use client";

import React, { useEffect, useState } from "react";
import { CaretLeft, CaretRight } from "@phosphor-icons/react";

interface HeroSlide {
  src: string;
  title: string;
  subtitle: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    src: "/images/hero-casa-campo.jpg",
    title: "Contemporânea em Concreto e Madeira",
    subtitle: "Vãos amplos e integração total com o jardim",
  },
  {
    src: "/images/hero-casa-condominio-terrea.jpg",
    title: "Casa Térrea Contemporânea",
    subtitle: "Padrão Médio/Alto • Beiral amadeirado, esquadrias pretas e jardim frontal",
  },
  {
    src: "/images/hero-casa-minimalista.jpg",
    title: "Minimalismo Orgânico em Pedra e Vidro",
    subtitle: "Pedra Moledo, vidro piso-teto e piscina de borda infinita",
  },
  {
    src: "/images/hero-casa-compacta-moderna.jpg",
    title: "Casa Térrea Funcional",
    subtitle: "Padrão Compacto • Projeto inteligente com sala elevada e garagem integrada",
  },
  {
    src: "/images/hero-casa-pavilhao.jpg",
    title: "Casa Térrea Pavilhonar",
    subtitle: "Estrutura leve em aço, brises de cumaru e luz natural",
  },
  {
    src: "/images/hero-casa-sobrado-medio.jpg",
    title: "Sobrado Contemporâneo",
    subtitle: "Médio Padrão • Dois pavimentos, varanda em vidro e brises de madeira",
  },
  {
    src: "/images/sobre-lar-campo.jpg",
    title: "Refúgio no Interior Paulista",
    subtitle: "Arquitetura autoral planejada para o seu terreno",
  },
  {
    src: "/images/hero-casa-alto-padrao-campo.jpg",
    title: "Residência de Alto Padrão",
    subtitle: "Alto Padrão • Pé-direito duplo, pedra natural e paisagismo tropical",
  },
];

const AUTO_ADVANCE_MS = 4500;

export function HeroHouseCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  const currentSlide = HERO_SLIDES[activeIndex];

  return (
    <div
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      aria-roledescription="carousel"
      aria-label="Estilos de casas de campo no interior de São Paulo"
      className="revo-photo-wrap group relative aspect-[16/10] w-full overflow-hidden rounded-[18px] border border-[var(--border-subtle)] bg-[var(--surface-subtle)]"
    >
      {HERO_SLIDES.map((slide, idx) => {
        const isActive = idx === activeIndex;
        return (
          <img
            key={slide.src}
            src={slide.src}
            alt={`${slide.title}, ${slide.subtitle}`}
            width={1600}
            height={1000}
            loading={idx === 0 ? "eager" : "lazy"}
            fetchPriority={idx === 0 ? "high" : "auto"}
            aria-hidden={!isActive}
            className={`revo-photo absolute inset-0 h-full w-full object-cover transition-all duration-1000 ease-out ${
              isActive ? "z-[1] scale-100 opacity-100" : "z-0 scale-[1.04] opacity-0"
            }`}
          />
        );
      })}

      {/* Gradiente sutil na base para leitura limpa da legenda e dos indicadores */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-28 bg-gradient-to-t from-[#101e26]/75 via-[#101e26]/25 to-transparent"
      />

      {/* Controles laterais discretos ao passar o mouse */}
      <button
        type="button"
        onClick={goPrev}
        aria-label="Estilo anterior de casa de campo"
        className="absolute top-1/2 left-3 z-[3] flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#182932] opacity-0 shadow-sm backdrop-blur-sm transition-all duration-200 hover:bg-white group-hover:opacity-100 focus:opacity-100"
      >
        <CaretLeft size={16} weight="bold" aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={goNext}
        aria-label="Próximo estilo de casa de campo"
        className="absolute top-1/2 right-3 z-[3] flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#182932] opacity-0 shadow-sm backdrop-blur-sm transition-all duration-200 hover:bg-white group-hover:opacity-100 focus:opacity-100"
      >
        <CaretRight size={16} weight="bold" aria-hidden="true" />
      </button>

      {/* Legenda do estilo arquitetônico + indicadores minimalistas */}
      <div className="absolute inset-x-4 bottom-4 z-[3] flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold tracking-tight text-white sm:text-sm">
            {currentSlide.title}
          </p>
          <p className="truncate text-[11px] text-white/80">
            {currentSlide.subtitle}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5" role="tablist" aria-label="Selecionar slide">
          {HERO_SLIDES.map((slide, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={slide.src}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Ver ${slide.title}`}
                onClick={() => setActiveIndex(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  active ? "w-6 bg-[#5cd5d9]" : "w-1.5 bg-white/55 hover:bg-white/85"
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
