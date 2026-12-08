"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";

export type BrandMarkVariant = "badge" | "minimal" | "monogram";
export type BrandAnimationStyle = "draw" | "reveal" | "bloom" | "ambient";

interface BrandMarkProps {
  size?: number;
  variant?: BrandMarkVariant;
  tone?: "light" | "dark";
  animated?: boolean;
  loop?: boolean;
  className?: string;
}

const ARCHITECTURAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Ícone minimalista derivado do arco arredondado da tipografia "novo lar".
 * Variações:
 * - "minimal": arco puro + ponto ciano, sem caixa externa
 * - "monogram": ligadura minimalista "nl" + ponto ciano
 * - "badge": arco minimalista sobre fundo petróleo (ideal para favicon e avatar)
 */
export function BrandMark({
  size = 34,
  variant = "badge",
  tone = "light",
  animated = false,
  className = "",
}: BrandMarkProps) {
  const prefersReduced = useReducedMotion();
  const shouldAnimate = animated && !prefersReduced;
  const strokeColor = tone === "light" ? "#FFFFFF" : "#182932";
  const accentColor = tone === "light" ? "#5CD5D9" : "#189AA0";

  if (variant === "minimal") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <motion.path
          d="M9 31V19C9 12.9249 13.9249 8 20 8C26.0751 8 31 12.9249 31 19V31"
          stroke={strokeColor}
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={shouldAnimate ? { pathLength: 0, opacity: 0.4 } : false}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.7, ease: ARCHITECTURAL_EASE }}
        />
        <motion.circle
          cx="20"
          cy="30"
          r="2.7"
          fill={accentColor}
          initial={shouldAnimate ? { scale: 0, opacity: 0 } : false}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.45, type: "spring", stiffness: 320, damping: 18 }}
          style={{ transformOrigin: "20px 30px" }}
        />
      </svg>
    );
  }

  if (variant === "monogram") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 40"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 ${className}`}
      >
        <motion.path
          d="M7 31V20C7 14.4772 11.4772 10 17 10C22.5228 10 27 14.4772 27 20V31"
          stroke={strokeColor}
          strokeWidth="3.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={shouldAnimate ? { pathLength: 0, opacity: 0.4 } : false}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.65, ease: ARCHITECTURAL_EASE }}
        />
        <motion.path
          d="M35 7V26.5C35 29.2614 37.2386 31.5 40 31.5"
          stroke={strokeColor}
          strokeOpacity="0.82"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={shouldAnimate ? { pathLength: 0, opacity: 0 } : false}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ delay: 0.25, duration: 0.55, ease: ARCHITECTURAL_EASE }}
        />
        <motion.circle
          cx="17"
          cy="29.8"
          r="2.4"
          fill={accentColor}
          initial={shouldAnimate ? { scale: 0, opacity: 0 } : false}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.48, type: "spring", stiffness: 320, damping: 18 }}
          style={{ transformOrigin: "17px 29.8px" }}
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect width="64" height="64" rx="18" fill="#182932" />
      <motion.path
        d="M19 44.5V29C19 21.8203 24.8203 16 32 16C39.1797 16 45 21.8203 45 29V44.5"
        stroke="#FFFFFF"
        strokeWidth="4.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={shouldAnimate ? { pathLength: 0, opacity: 0.4 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.7, ease: ARCHITECTURAL_EASE }}
      />
      <motion.circle
        cx="32"
        cy="43.5"
        r="3.6"
        fill="#5CD5D9"
        initial={shouldAnimate ? { scale: 0, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.45, type: "spring", stiffness: 320, damping: 18 }}
        style={{ transformOrigin: "32px 43.5px" }}
      />
    </svg>
  );
}

interface BrandLogoProps {
  size?: number;
  subtitle?: string;
  showIcon?: boolean;
  iconVariant?: BrandMarkVariant;
  showSubtitleOnMobile?: boolean;
  tone?: "light" | "dark";
  animated?: boolean;
  animationStyle?: BrandAnimationStyle;
}

/**
 * Wordmark tipográfico autoral "novo lar" com coreografia vetorial de desenho:
 * cada curva arredondada é traçada em sequência com easing arquitetônico
 * e assinatura pulsante no ponto ciano.
 */
export function BrandLogo({
  size = 32,
  subtitle = "",
  showIcon = false,
  iconVariant = "minimal",
  showSubtitleOnMobile = false,
  tone = "light",
  animated = false,
  animationStyle = "draw",
}: BrandLogoProps) {
  const prefersReduced = useReducedMotion();
  const shouldAnimate = animated && !prefersReduced;
  const isDraw = shouldAnimate && animationStyle === "draw";
  const isReveal = shouldAnimate && animationStyle === "reveal";
  const isBloom = shouldAnimate && animationStyle === "bloom";
  const isAmbient = shouldAnimate && animationStyle === "ambient";

  const mainInk = tone === "light" ? "#FFFFFF" : "#182932";
  const secondaryInk = tone === "light" ? "#E2F1F3" : "#2A4754";
  const accentDot = tone === "light" ? "#5CD5D9" : "#189AA0";
  const subtitleColor =
    tone === "light" ? "text-white/55" : "text-[var(--ink-muted)]";

  const wordmarkHeight = Math.max(24, Math.round(size * 0.88));
  const wordmarkWidth = Math.round(wordmarkHeight * (206 / 44));

  const drawTransition = (delay: number, duration = 0.52) => ({
    pathLength: { delay, duration, ease: ARCHITECTURAL_EASE },
    opacity: { delay, duration: 0.2 },
  });

  return (
    <motion.span
      className="group/logo inline-flex min-w-0 items-center gap-2.5"
      whileHover={prefersReduced ? undefined : "hover"}
    >
      {showIcon && (
        <BrandMark
          size={Math.round(wordmarkHeight * 0.95)}
          variant={iconVariant}
          tone={tone}
          animated={animated}
        />
      )}

      <span className="inline-flex min-w-0 flex-col justify-center">
        <motion.svg
          width={wordmarkWidth}
          height={wordmarkHeight}
          viewBox="0 0 206 44"
          fill="none"
          role="img"
          aria-label="novo lar"
          className="shrink-0 overflow-visible"
          initial={
            isReveal
              ? { opacity: 0, y: 12 }
              : isBloom
                ? { opacity: 0, scale: 0.92 }
                : false
          }
          animate={
            isReveal
              ? { opacity: 1, y: 0 }
              : isBloom
                ? { opacity: 1, scale: 1 }
                : undefined
          }
          transition={{ duration: 0.7, ease: ARCHITECTURAL_EASE }}
        >
          {/* n — arco arquitetônico contínuo */}
          <motion.path
            d="M6 34V22.5C6 16.701 10.701 12 16.5 12C22.299 12 27 16.701 27 22.5V34"
            stroke={mainInk}
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={isDraw ? { pathLength: 0, opacity: 0 } : false}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={drawTransition(0.04, 0.56)}
          />
          {/* o — círculo geométrico cheio */}
          <motion.circle
            cx="46.5"
            cy="23.5"
            r="10.5"
            stroke={mainInk}
            strokeWidth="4.6"
            strokeLinecap="round"
            initial={isDraw ? { pathLength: 0, opacity: 0 } : false}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={drawTransition(0.16, 0.5)}
          />
          {/* v — vértice fluido e arredondado */}
          <motion.path
            d="M65.5 13.5L74.2 31.8C75.1 33.7 77.9 33.7 78.8 31.8L87.5 13.5"
            stroke={mainInk}
            strokeWidth="4.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={isDraw ? { pathLength: 0, opacity: 0 } : false}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={drawTransition(0.28, 0.48)}
          />
          {/* o — segundo círculo geométrico */}
          <motion.circle
            cx="106.5"
            cy="23.5"
            r="10.5"
            stroke={mainInk}
            strokeWidth="4.6"
            strokeLinecap="round"
            initial={isDraw ? { pathLength: 0, opacity: 0 } : false}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={drawTransition(0.38, 0.5)}
          />

          {/* Halo discreto no ponto ciano (pulsa no hover ou em modo ambient) */}
          <motion.circle
            cx="127"
            cy="31.5"
            r="6.5"
            fill={accentDot}
            initial={{ scale: 0.4, opacity: 0 }}
            animate={
              isAmbient
                ? { scale: [0.7, 2.0, 0.7], opacity: [0.1, 0.32, 0.1] }
                : shouldAnimate
                  ? { scale: [0.4, 1.35, 1], opacity: [0, 0.35, 0] }
                  : { scale: 0.4, opacity: 0 }
            }
            variants={{
              hover: { scale: [0.8, 1.5, 1.1], opacity: [0.15, 0.4, 0] },
            }}
            transition={
              isAmbient
                ? { duration: 2.8, repeat: Infinity, ease: "easeInOut" }
                : { delay: shouldAnimate ? 0.56 : 0, duration: 0.75, ease: "easeOut" }
            }
            style={{ transformOrigin: "127px 31.5px" }}
          />

          {/* Ponto ciano de assinatura */}
          <motion.circle
            cx="127"
            cy="31.5"
            r="3"
            fill={accentDot}
            initial={shouldAnimate && !isAmbient ? { scale: 0, opacity: 0 } : false}
            animate={
              isAmbient
                ? { scale: [1, 1.24, 1], opacity: 1 }
                : { scale: 1, opacity: 1 }
            }
            variants={{
              hover: { scale: 1.3 },
            }}
            transition={
              isAmbient
                ? { duration: 2.8, repeat: Infinity, ease: "easeInOut" }
                : {
                    delay: shouldAnimate ? 0.54 : 0,
                    type: "spring",
                    stiffness: 380,
                    damping: 18,
                  }
            }
            style={{ transformOrigin: "127px 31.5px" }}
          />

          {/* l — haste elegante com curva suave na base */}
          <motion.path
            d="M140 8.5V28.5C140 31.8137 142.686 34.5 146 34.5"
            stroke={secondaryInk}
            strokeWidth="3.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={isDraw ? { pathLength: 0, opacity: 0 } : false}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={drawTransition(0.56, 0.44)}
          />
          {/* a — formato circular de um andar com haste limpa */}
          <motion.circle
            cx="163"
            cy="24"
            r="9.8"
            stroke={secondaryInk}
            strokeWidth="3.3"
            strokeLinecap="round"
            initial={isDraw ? { pathLength: 0, opacity: 0 } : false}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={drawTransition(0.68, 0.46)}
          />
          <motion.path
            d="M172.8 14.5V34"
            stroke={secondaryInk}
            strokeWidth="3.3"
            strokeLinecap="round"
            initial={isDraw ? { pathLength: 0, opacity: 0 } : false}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={drawTransition(0.76, 0.32)}
          />
          {/* r — arco minimalista aberto */}
          <motion.path
            d="M185.5 34V22.5C185.5 16.701 190.201 12 196 12C198 12 199.8 12.55 201.3 13.5"
            stroke={secondaryInk}
            strokeWidth="3.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={isDraw ? { pathLength: 0, opacity: 0 } : false}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={drawTransition(0.84, 0.44)}
          />
        </motion.svg>

        {subtitle && (
          <motion.span
            initial={shouldAnimate ? { opacity: 0, y: 4 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.92, duration: 0.45, ease: ARCHITECTURAL_EASE }}
            className={`${
              showSubtitleOnMobile ? "block" : "hidden sm:block"
            } mt-1 truncate font-sans text-[9.5px] font-normal uppercase tracking-[0.18em] ${subtitleColor}`}
          >
            {subtitle}
          </motion.span>
        )}
      </span>
    </motion.span>
  );
}
