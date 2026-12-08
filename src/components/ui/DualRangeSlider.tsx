"use client";

import React from "react";

interface DualRangeSliderProps {
  min: number;
  max: number;
  step?: number;
  minValue: number;
  maxValue: number;
  onChange: (nextMin: number, nextMax: number) => void;
  unit?: string;
  maxLabelSuffix?: string;
  ariaLabelMin?: string;
  ariaLabelMax?: string;
}

export function DualRangeSlider({
  min,
  max,
  step = 50,
  minValue,
  maxValue,
  onChange,
  unit = "m²",
  maxLabelSuffix = "+",
  ariaLabelMin = "Valor mínimo",
  ariaLabelMax = "Valor máximo",
}: DualRangeSliderProps) {
  const safeMin = Math.max(min, Math.min(minValue, maxValue - step));
  const safeMax = Math.min(max, Math.max(maxValue, safeMin + step));

  const leftPercent = ((safeMin - min) / (max - min)) * 100;
  const rightPercent = ((safeMax - min) / (max - min)) * 100;

  return (
    <div className="space-y-3">
      {/* Valores ativos formatados */}
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="rounded-md bg-[var(--surface-canvas)] px-2 py-1 font-mono font-semibold text-[var(--ink-primary)]">
          {safeMin.toLocaleString("pt-BR")} {unit}
        </span>
        <span className="text-[11px] text-[var(--ink-muted)]">até</span>
        <span className="rounded-md bg-[var(--surface-canvas)] px-2 py-1 font-mono font-semibold text-[var(--ink-primary)]">
          {safeMax.toLocaleString("pt-BR")}
          {safeMax >= max ? maxLabelSuffix : ""} {unit}
        </span>
      </div>

      {/* Trilha + duas bolinhas arrastáveis */}
      <div className="relative flex h-6 items-center">
        {/* Trilha de fundo */}
        <div className="h-1.5 w-full rounded-full bg-[#dce5e9]" />

        {/* Trilha ativa entre as duas bolinhas */}
        <div
          className="pointer-events-none absolute h-1.5 rounded-full bg-[#182932]"
          style={{
            left: `${leftPercent}%`,
            width: `${Math.max(0, rightPercent - leftPercent)}%`,
          }}
        />

        {/* Bolinha esquerda (mínimo) */}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={safeMin}
          aria-label={ariaLabelMin}
          onChange={(e) => {
            const val = Math.min(Number(e.target.value), safeMax - step);
            onChange(val, safeMax);
          }}
          className="dual-range-thumb pointer-events-none absolute inset-0 z-20 h-6 w-full appearance-none bg-transparent"
        />

        {/* Bolinha direita (máximo) */}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={safeMax}
          aria-label={ariaLabelMax}
          onChange={(e) => {
            const val = Math.max(Number(e.target.value), safeMin + step);
            onChange(safeMin, val);
          }}
          className="dual-range-thumb pointer-events-none absolute inset-0 z-30 h-6 w-full appearance-none bg-transparent"
        />
      </div>

      <div className="flex justify-between font-mono text-[10px] text-[var(--ink-muted)]">
        <span>
          {min.toLocaleString("pt-BR")} {unit}
        </span>
        <span>
          {max.toLocaleString("pt-BR")}
          {maxLabelSuffix} {unit}
        </span>
      </div>
    </div>
  );
}
