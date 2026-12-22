"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Info } from "@phosphor-icons/react";

/**
 * Linha de opção com um ícone de informação. No computador, o detalhe abre como tooltip
 * ao passar o mouse (o clique fixa). No toque, abre logo abaixo, como um acordeão.
 */
export function InfoRow({
  label,
  className,
  children,
  details,
}: {
  /** Nome da opção, usado no rótulo do ícone. */
  label: string;
  className?: string;
  children: React.ReactNode;
  details: React.ReactNode;
}) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [floating, setFloating] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const open = hovered || pinned;

  useEffect(() => {
    const media = window.matchMedia("(hover: hover) and (min-width: 640px)");
    const sync = () => setFloating(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = () => {
      setPinned(false);
      setHovered(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const onPointer = (e: PointerEvent) => {
      if (floating && !rootRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open, floating]);

  return (
    <div
      ref={rootRef}
      className={`relative ${className ?? ""}`}
      onMouseLeave={() => {
        // Não fecha enquanto a pessoa digita ou navega dentro do tooltip
        if (!rootRef.current?.querySelector(`[data-panel]:focus-within`)) setHovered(false);
      }}
    >
      <div className="flex items-center gap-1 pr-1.5">
        <div className="min-w-0 flex-1">{children}</div>
        <button
          type="button"
          aria-label={`Ver detalhes de ${label}`}
          aria-expanded={open}
          aria-controls={id}
          onMouseEnter={() => floating && setHovered(true)}
          onClick={() => {
            setPinned((v) => !v);
            if (pinned) setHovered(false);
          }}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-[var(--surface-subtle)] ${
            open ? "text-[var(--ink-primary)]" : "text-[var(--ink-muted)]"
          }`}
        >
          <Info size={20} weight="light" aria-hidden="true" />
        </button>
      </div>

      {open && (
        <div
          id={id}
          data-panel
          className={
            floating
              ? "absolute top-full right-0 z-30 w-[min(34rem,100%)] pt-1.5"
              : "border-t border-[var(--border-subtle)]"
          }
        >
          <div
            className={
              floating
                ? "max-h-[min(70vh,32rem)] overflow-y-auto overscroll-contain rounded-xl border border-[var(--border-strong)] bg-white p-4 shadow-[var(--shadow-elevated)]"
                : "p-4"
            }
          >
            {details}
          </div>
        </div>
      )}
    </div>
  );
}
