"use client";

import React from "react";

interface DestinationHouseIllustrationProps {
  contracted?: boolean;
  compact?: boolean;
}

export function DestinationHouseIllustration({
  contracted = false,
  compact = false,
}: DestinationHouseIllustrationProps) {
  return (
    <div
      className={`rounded-xl border transition-colors ${contracted
        ? "border-[var(--accent-primary)] bg-[var(--accent-soft)]"
        : "border-[var(--border-subtle)] bg-[var(--surface-canvas)]"
        } ${compact ? "p-3.5" : "p-6"}`}
    >
      <div className="flex items-center gap-4">
        <svg
          width={compact ? 56 : 84}
          height={compact ? 48 : 72}
          viewBox="0 0 120 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="Ilustração minimalista de uma casa contemporânea"
          className="shrink-0"
        >
          {/* Linha de solo */}
          <line
            x1="8"
            y1="88"
            x2="112"
            y2="88"
            stroke={contracted ? "#0F5132" : "#697873"}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Volume principal da casa */}
          <path
            d="M24 88V48L60 20L96 48V88"
            stroke={contracted ? "#0F5132" : "#121917"}
            strokeWidth="2.5"
            strokeLinejoin="round"
            fill={contracted ? "#FFFFFF" : "#F7F8F7"}
          />
          {/* Beiral arquitetônico contemporâneo */}
          <path
            d="M16 52L60 18L104 52"
            stroke={contracted ? "#0F5132" : "#121917"}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Porta principal */}
          <rect
            x="52"
            y="60"
            width="16"
            height="28"
            rx="1.5"
            stroke={contracted ? "#0F5132" : "#121917"}
            strokeWidth="2.2"
            fill={contracted ? "#E8F3ED" : "#EFF2F0"}
          />
          {/* Janela esquerda */}
          <rect
            x="32"
            y="58"
            width="12"
            height="14"
            rx="1.5"
            stroke={contracted ? "#0F5132" : "#4B5954"}
            strokeWidth="2"
          />
          {/* Janela direita */}
          <rect
            x="76"
            y="58"
            width="12"
            height="14"
            rx="1.5"
            stroke={contracted ? "#0F5132" : "#4B5954"}
            strokeWidth="2"
          />
          {/* Claraboia / janela superior */}
          <circle
            cx="60"
            cy="40"
            r="5"
            stroke={contracted ? "#0F5132" : "#4B5954"}
            strokeWidth="2"
          />
        </svg>

        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--accent-primary)]">
            Destino final
          </p>
          <p className={`font-bold tracking-tight text-[var(--ink-primary)] ${compact ? "text-sm" : "text-lg"}`}>
            {contracted
              ? "SEU NOVO LAR COMEÇA AQUI"
              : "Seu Novo Lar"}
          </p>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            {contracted
              ? "Todas as etapas de viabilização foram concluídas e a conexão com o construtor foi formalizada."
              : "Organize as 13 etapas de viabilização até a conexão com os construtores."}
          </p>
        </div>
      </div>
    </div>
  );
}
