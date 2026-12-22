"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { CaretDown, Check } from "@phosphor-icons/react";
import { CountryFlag } from "@/components/ui/CountryFlag";
import { PHONE_COUNTRIES, findCountry } from "@/lib/phoneCountries";

const normalize = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Seletor de DDI: mostra só a bandeira e o código, com busca na lista. */
export function CountrySelect({
  value,
  onChange,
}: {
  value: string;
  onChange: (iso: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const selected = findCountry(value);

  const filtered = useMemo(() => {
    const q = normalize(query.trim().replace(/^\+/, ""));
    if (!q) return PHONE_COUNTRIES;
    return PHONE_COUNTRIES.filter((c) => normalize(c.name).includes(q) || c.dial.startsWith(q));
  }, [query]);

  useEffect(() => {
    if (!open) return;
    searchRef.current?.focus();
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [open]);

  useEffect(() => {
    listRef.current?.children[highlight]?.scrollIntoView({ block: "nearest" });
  }, [highlight]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const choose = (iso: string) => {
    onChange(iso);
    close();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlight((h) => Math.min(filtered.length - 1, h + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(0, h - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (filtered[highlight]) choose(filtered[highlight].iso);
    }
  };

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`País do telefone: ${selected.name}, +${selected.dial}`}
        onClick={() => {
          setQuery("");
          setHighlight(Math.max(0, PHONE_COUNTRIES.findIndex((c) => c.iso === selected.iso)));
          setOpen((v) => !v);
        }}
        className="flex min-h-[44px] items-center gap-1.5 border-b-2 border-[#c9d6dc] py-3 font-mono text-base font-medium text-[var(--ink-primary)] transition-colors hover:border-[#182932] sm:text-lg"
      >
        <CountryFlag iso={selected.iso} className="h-4 w-6 shrink-0 rounded-[2px]" />
        <span>+{selected.dial}</span>
        <CaretDown size={12} aria-hidden="true" className="text-[var(--ink-muted)]" />
      </button>

      {open && (
        <div
          data-no-swipe
          onKeyDown={onKeyDown}
          className="absolute top-full left-0 z-30 mt-1.5 w-[min(18rem,calc(100vw-4rem))] rounded-xl border border-[var(--border-subtle)] bg-white p-1.5 shadow-[var(--shadow-elevated)]"
        >
          <input
            ref={searchRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setHighlight(0);
            }}
            placeholder="Buscar país ou código"
            aria-label="Buscar país ou código"
            autoComplete="off"
            className="mb-1.5 w-full rounded-lg bg-[var(--surface-canvas)] px-3 py-2 text-sm text-[var(--ink-primary)]"
          />
          <ul ref={listRef} role="listbox" aria-label="Países" className="max-h-56 overflow-y-auto overscroll-contain">
            {filtered.map((c, i) => (
              <li
                key={c.iso}
                role="option"
                aria-selected={c.iso === selected.iso}
                onClick={() => choose(c.iso)}
                onMouseEnter={() => setHighlight(i)}
                className={`flex min-h-[40px] cursor-pointer items-center gap-2.5 rounded-lg px-2.5 text-sm text-[var(--ink-primary)] ${
                  i === highlight ? "bg-[var(--surface-subtle)]" : ""
                }`}
              >
                <CountryFlag iso={c.iso} className="h-3.5 w-5 shrink-0 rounded-[2px]" />
                <span className="min-w-0 flex-1 truncate">{c.name}</span>
                <span className="font-mono text-xs text-[var(--ink-muted)]">+{c.dial}</span>
                {c.iso === selected.iso && <Check size={14} aria-hidden="true" />}
              </li>
            ))}
            {filtered.length === 0 && (
              <li className="px-2.5 py-2 text-sm text-[var(--ink-muted)]">Nenhum país encontrado.</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
