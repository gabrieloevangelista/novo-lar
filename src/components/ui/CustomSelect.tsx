"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { CaretDown, Check } from "@phosphor-icons/react";

export interface CustomSelectOption {
  value: string;
  label: string;
  description?: string;
}

interface CustomSelectProps {
  label?: string;
  ariaLabel?: string;
  value: string;
  options: CustomSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  variant?: "bar" | "field";
  className?: string;
}

export function CustomSelect({
  label,
  ariaLabel,
  value,
  options,
  onChange,
  placeholder = "Selecione",
  variant = "field",
  className = "",
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  const labelId = useId();

  const selectedOption = options.find((o) => o.value === value);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleToggle = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        const idx = options.findIndex((o) => o.value === value);
        setActiveIndex(idx >= 0 ? idx : 0);
      }
      return next;
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(0);
      } else {
        setActiveIndex((prev) => (prev + 1) % options.length);
      }
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setActiveIndex(options.length - 1);
      } else {
        setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
      }
      return;
    }
    if (e.key === "Enter" || e.key === " ") {
      if (open && activeIndex >= 0 && options[activeIndex]) {
        e.preventDefault();
        onChange(options[activeIndex].value);
        setOpen(false);
      } else if (!open) {
        e.preventDefault();
        handleToggle();
      }
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {variant === "bar" ? (
        <button
          type="button"
          onClick={handleToggle}
          onKeyDown={handleKeyDown}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-labelledby={label ? labelId : undefined}
          aria-label={!label ? ariaLabel : undefined}
          className="flex w-full flex-col rounded-[8px] bg-white px-3.5 py-2 text-left transition-colors duration-200 hover:bg-[#fafcfd]"
        >
          {label && (
            <span
              id={labelId}
              className="block text-[11px] font-medium text-[var(--ink-muted)]"
            >
              {label}
            </span>
          )}
          <span className="mt-0.5 flex w-full items-center justify-between gap-2 text-sm font-medium text-[var(--ink-primary)]">
            <span className="truncate">{selectedOption?.label || placeholder}</span>
            <CaretDown
              size={15}
              weight="bold"
              className={`shrink-0 text-[var(--ink-muted)] transition-transform duration-200 ${
                open ? "rotate-180 text-[var(--surface-strong)]" : ""
              }`}
              aria-hidden="true"
            />
          </span>
        </button>
      ) : (
        <div>
          {label && (
            <span
              id={labelId}
              className="mb-1.5 block text-xs font-bold text-[var(--ink-primary)]"
            >
              {label}
            </span>
          )}
          <button
            type="button"
            onClick={handleToggle}
            onKeyDown={handleKeyDown}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={listboxId}
            aria-labelledby={label ? labelId : undefined}
            aria-label={!label ? ariaLabel : undefined}
            className="flex min-h-[38px] w-full items-center justify-between gap-2 rounded-[8px] border border-[var(--border-strong)] bg-white px-3 py-2 text-left text-xs font-medium text-[var(--ink-primary)] transition-colors duration-200 hover:border-[var(--surface-strong)]"
          >
            <span className="truncate">{selectedOption?.label || placeholder}</span>
            <CaretDown
              size={14}
              weight="bold"
              className={`shrink-0 text-[var(--ink-muted)] transition-transform duration-200 ${
                open ? "rotate-180 text-[var(--surface-strong)]" : ""
              }`}
              aria-hidden="true"
            />
          </button>
        </div>
      )}

      {open && (
        <ul
          id={listboxId}
          role="listbox"
          tabIndex={-1}
          className="absolute right-0 left-0 z-50 mt-1.5 max-h-64 overflow-y-auto rounded-[10px] border border-[var(--border-subtle)] bg-white p-1 shadow-[var(--shadow-elevated)]"
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isHighlighted = idx === activeIndex;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-[7px] px-3 py-2 text-left text-xs transition-colors duration-150 ${
                    isSelected
                      ? "bg-[var(--accent-soft)] font-semibold text-[var(--surface-strong)]"
                      : isHighlighted
                        ? "bg-[var(--surface-subtle)] text-[var(--ink-primary)]"
                        : "text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
                  }`}
                >
                  <div className="min-w-0">
                    <span className="block truncate">{opt.label}</span>
                    {opt.description && (
                      <span className="block truncate text-[11px] font-normal text-[var(--ink-muted)]">
                        {opt.description}
                      </span>
                    )}
                  </div>
                  {isSelected && (
                    <Check
                      size={14}
                      weight="bold"
                      className="shrink-0 text-[var(--surface-strong)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
