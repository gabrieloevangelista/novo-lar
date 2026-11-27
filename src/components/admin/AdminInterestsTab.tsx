"use client";

import React from "react";
import { usePlatform } from "@/context/PlatformContext";
import { INTEREST_STATUS_LABELS, INTEREST_TYPE_LABELS } from "@/lib/seedData";
import { formatCurrencyBRL, formatDateTimeBR } from "@/lib/integrations";
import type { InterestPipelineStatus } from "@/types/platform";

export function AdminInterestsTab() {
  const { purchaseInterests, realEstatePartners, updateInterestStatus } = usePlatform();

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-[var(--ink-primary)]">
          Gestão dos Interesses Imobiliários
        </h2>
        <p className="text-xs text-[var(--ink-secondary)]">
          Acompanhe solicitações de informações, visitas e direcione cada lead ao parceiro responsável.
        </p>
      </div>

      {purchaseInterests.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-white p-8 text-center text-xs text-[var(--ink-secondary)]">
          Nenhuma solicitação de interesse imobiliário registrada ainda.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-white">
          <table className="w-full min-w-[900px] text-left text-xs">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)] text-[var(--ink-muted)]">
              <tr>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-3 py-3">Empreendimento / Lote</th>
                <th className="px-3 py-3">Tipo</th>
                <th className="px-3 py-3">Valor Anunciado</th>
                <th className="px-3 py-3">Data</th>
                <th className="px-3 py-3">Responsável</th>
                <th className="px-3 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {purchaseInterests.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-[var(--ink-primary)]">{item.clientName}</p>
                    <p className="text-[11px] text-[var(--ink-muted)]">
                      {item.clientPhone || item.clientEmail}
                    </p>
                  </td>
                  <td className="px-3 py-3">
                    <p className="font-semibold">{item.developmentName}</p>
                    {item.lotLabel && (
                      <p className="text-[11px] text-[var(--ink-muted)]">{item.lotLabel}</p>
                    )}
                  </td>
                  <td className="px-3 py-3">{INTEREST_TYPE_LABELS[item.interestType]}</td>
                  <td className="px-3 py-3">{formatCurrencyBRL(item.announcedPrice)}</td>
                  <td className="px-3 py-3 font-mono text-[11px]">
                    {formatDateTimeBR(item.createdAt)}
                  </td>
                  <td className="px-3 py-3">
                    <select
                      aria-label="Direcionar para parceiro responsável"
                      value={item.partnerId || ""}
                      onChange={(e) =>
                        updateInterestStatus(item.id, item.status, e.target.value || undefined)
                      }
                      className="rounded-md border border-[var(--border-strong)] bg-white px-2 py-1 text-xs"
                    >
                      <option value="">{item.partnerName || "Definir parceiro"}</option>
                      {realEstatePartners.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.company})
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-3">
                    <select
                      aria-label="Atualizar status do interesse"
                      value={item.status}
                      onChange={(e) =>
                        updateInterestStatus(item.id, e.target.value as InterestPipelineStatus)
                      }
                      className="rounded-md border border-[var(--border-strong)] bg-white px-2 py-1 text-xs font-semibold"
                    >
                      {Object.entries(INTEREST_STATUS_LABELS).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
