"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, SlidersHorizontal, X } from "@phosphor-icons/react";

const CONSENT_STORAGE_KEY = "novolar:lgpd-consent-v1";

interface ConsentPreference {
  version: string;
  essential: true;
  analytics: boolean;
  updatedAt: string;
}

export function LgpdConsentBanner() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CONSENT_STORAGE_KEY);
      if (!saved) {
        setVisible(true);
      }
    } catch {
      // Fallback silencioso se storage estiver bloqueado
    }
  }, []);

  if (!visible || pathname?.startsWith("/acesso-gestao-nl-8492")) {
    return null;
  }

  const savePreference = (analytics: boolean) => {
    const payload: ConsentPreference = {
      version: "2026-12",
      essential: true,
      analytics,
      updatedAt: new Date().toISOString(),
    };
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignora erro de quota
    }
    window.dispatchEvent(new Event("novolar:consent"));
    setVisible(false);
  };

  return (
    <aside
      role="dialog"
      aria-live="polite"
      aria-label="Aviso de Privacidade e Cookies (LGPD)"
      className="fixed inset-x-3 bottom-[calc(var(--tabbar-offset)+0.75rem)] z-50 mx-auto max-w-4xl sm:inset-x-6 sm:bottom-[calc(var(--tabbar-offset)+1.25rem)]"
    >
      <div className="rounded-2xl border border-[#182932]/15 bg-white/95 p-4 shadow-[0_14px_40px_rgba(24,41,50,0.16)] backdrop-blur-md sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#182932]/8 text-[#182932]">
              <ShieldCheck size={18} weight="duotone" aria-hidden="true" />
            </span>

            <div className="space-y-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
              <p className="font-semibold text-[var(--ink-primary)]">
                Sua privacidade e proteção de dados (LGPD)
              </p>
              <p>
                Utilizamos cookies e armazenamento local essenciais para manter o progresso da sua
                jornada e melhorar sua experiência, em conformidade com a{" "}
                <strong className="font-medium text-[var(--ink-primary)]">
                  Lei nº 13.709/2018 (LGPD)
                </strong>
                . Ao continuar, você concorda com nossa{" "}
                <Link
                  href="/privacidade"
                  className="font-semibold text-[var(--accent-primary)] underline-offset-2 hover:underline"
                >
                  Política de Privacidade
                </Link>{" "}
                e com os{" "}
                <Link
                  href="/termos"
                  className="font-semibold text-[var(--accent-primary)] underline-offset-2 hover:underline"
                >
                  Termos de Uso
                </Link>
                .
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center lg:shrink-0">
            <button
              type="button"
              onClick={() => setShowPrefs((prev) => !prev)}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] sm:min-h-[38px] bg-white px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] transition hover:border-[#182932]/30 hover:text-[var(--ink-primary)]"
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
              <span>Preferências</span>
            </button>

            <button
              type="button"
              onClick={() => savePreference(false)}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-[var(--border-strong)] sm:min-h-[38px] bg-white px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-primary)] transition hover:border-[#182932]"
            >
              Somente essenciais
            </button>

            <button
              type="button"
              onClick={() => savePreference(true)}
              className="order-first col-span-2 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[#182932] px-4 sm:order-none sm:min-h-[38px] py-1.5 text-xs font-semibold text-white transition hover:bg-[#101d24]"
            >
              Aceitar e continuar
            </button>
          </div>
        </div>

        {showPrefs && (
          <div className="mt-4 space-y-3 border-t border-[var(--border-subtle)] pt-4 text-xs">
            <div className="flex items-center justify-between">
              <p className="font-semibold text-[var(--ink-primary)]">
                Gerenciar preferências de privacidade
              </p>
              <button
                type="button"
                onClick={() => setShowPrefs(false)}
                aria-label="Fechar preferências"
                className="rounded-md p-1 text-[var(--ink-muted)] hover:bg-slate-100 hover:text-[var(--ink-primary)]"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-3">
                <div>
                  <p className="font-semibold text-[var(--ink-primary)]">Cookies essenciais</p>
                  <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                    Necessários para salvar o progresso da jornada, segurança e navegação.
                  </p>
                </div>
                <span className="shrink-0 rounded bg-[#182932]/10 px-2 py-0.5 text-[10px] font-semibold text-[#182932]">
                  Sempre ativo
                </span>
              </div>

              <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-white p-3">
                <div>
                  <p className="font-semibold text-[var(--ink-primary)]">
                    Desempenho e experiência
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">
                    Ajuda a personalizar recomendações de loteamentos e otimizar a plataforma.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={analyticsEnabled}
                  onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#182932]"
                />
              </label>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => savePreference(analyticsEnabled)}
                className="inline-flex min-h-[40px] w-full items-center justify-center rounded-lg bg-[var(--accent-primary)] sm:min-h-[36px] sm:w-auto px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[var(--accent-hover)]"
              >
                Salvar minhas preferências
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
