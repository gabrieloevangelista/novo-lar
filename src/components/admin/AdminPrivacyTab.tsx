"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Select } from "@/components/ui/CustomSelect";
import { formatDateTimeBR } from "@/lib/integrations";
import {
  DATA_REQUEST_DEADLINE_DAYS,
  DATA_REQUEST_STATUS,
  DATA_REQUEST_TYPES,
  type DataRequest,
} from "@/lib/dataRequestTypes";

export function AdminPrivacyTab() {
  const [requests, setRequests] = useState<DataRequest[] | null>(null);
  const [confirming, setConfirming] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/privacy/request", { cache: "no-store" });
    const data = (await res.json().catch(() => null)) as { requests?: DataRequest[]; error?: string } | null;
    setRequests(data?.requests ?? []);
    if (!res.ok) setNotice(data?.error || "Não foi possível carregar os pedidos.");
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const update = async (id: string, change: { status?: string; erase?: boolean }) => {
    setConfirming("");
    const res = await fetch("/api/privacy/request", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...change }),
    });
    const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string; journeys?: number } | null;
    setNotice(
      data?.ok
        ? change.erase
          ? `Dados apagados (${data.journeys} ficha(s)). Avise o titular por e-mail.`
          : "Situação atualizada."
        : data?.error || "Não foi possível concluir."
    );
    load();
  };

  if (!requests) return <p className="text-xs text-[var(--ink-muted)]">Carregando pedidos...</p>;

  return (
    <div className="space-y-3">
      {notice && (
        <p role="status" className="rounded-lg bg-white px-4 py-3 text-xs font-semibold text-[var(--ink-primary)]">
          {notice}
        </p>
      )}
      {requests.length === 0 && (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-white p-8 text-center text-xs text-[var(--ink-secondary)]">
          Nenhum pedido de titular até agora.
        </div>
      )}
      {requests.map((r) => {
        const open = r.status === "aberto" || r.status === "em_andamento";
        const left = DATA_REQUEST_DEADLINE_DAYS - Math.floor((Date.now() - Date.parse(r.createdAt)) / 86_400_000);
        return (
          <article key={r.id} className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5 text-xs">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--ink-primary)]">{DATA_REQUEST_TYPES[r.type]}</p>
                <p className="mt-1 text-[var(--ink-secondary)]">
                  {[r.name, r.email, r.phone].filter(Boolean).join(" • ")}
                </p>
                <p className="mt-1 font-mono text-[11px] text-[var(--ink-muted)]">
                  {r.protocol} • {formatDateTimeBR(r.createdAt)}
                </p>
                {r.message && <p className="mt-2 max-w-2xl text-[var(--ink-secondary)]">{r.message}</p>}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {open && (
                  <span className={`font-semibold ${left <= 3 ? "text-red-700" : "text-[var(--ink-muted)]"}`}>
                    {left >= 0 ? `${left} dia(s) para responder` : "Prazo vencido"}
                  </span>
                )}
                <Select
                  aria-label={`Situação do pedido ${r.protocol}`}
                  value={r.status}
                  onChange={(e) => update(r.id, { status: e.target.value })}
                  className="rounded-lg border border-[var(--border-strong)] bg-white px-2.5 py-1.5 text-xs font-semibold"
                >
                  {Object.entries(DATA_REQUEST_STATUS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
                {open && (r.type === "exclusao" || r.type === "revogacao") && (
                  <button
                    type="button"
                    onClick={() => (confirming === r.id ? update(r.id, { erase: true }) : setConfirming(r.id))}
                    className="rounded-lg border border-red-300 px-3 py-1.5 font-bold text-red-700 hover:bg-red-50"
                  >
                    {confirming === r.id ? "Confirmar: apagar de vez" : "Apagar dados"}
                  </button>
                )}
              </div>
            </div>
            {confirming === r.id && (
              <p className="mt-3 text-red-700">
                Antes, confirme que o pedido veio do próprio titular. Apaga fichas, interesses e conta de {r.email}. Não tem volta.
              </p>
            )}
          </article>
        );
      })}
    </div>
  );
}
