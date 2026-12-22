"use client";

import { Select } from "@/components/ui/CustomSelect";
import React, { useMemo, useState } from "react";
import { CaretDown, CaretUp, Buildings, UserCircle } from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import { INTEREST_STATUS_LABELS, INTEREST_TYPE_LABELS } from "@/lib/seedData";
import { formatCurrencyBRL, formatDateTimeBR } from "@/lib/integrations";
import { groupInterestsByClient } from "@/lib/leads";
import type { InterestPipelineStatus } from "@/types/platform";

export function AdminInterestsTab() {
  const { purchaseInterests, realEstatePartners, updateInterestStatus } = usePlatform();
  const [collapsedClients, setCollapsedClients] = useState<Record<string, boolean>>({});

  const clientGroups = useMemo(
    () => groupInterestsByClient(purchaseInterests),
    [purchaseInterests]
  );

  const toggleClient = (key: string) => {
    setCollapsedClients((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  if (clientGroups.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-white p-8 text-center text-xs text-[var(--ink-secondary)]">
        Nenhuma solicitação de interesse imobiliário registrada ainda.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {clientGroups.map((group) => {
        const isCollapsed = Boolean(collapsedClients[group.clientKey]);
        return (
          <section
            key={group.clientKey}
            className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-white"
          >
            {/* Cabeçalho agrupado do cliente */}
            <button
              type="button"
              onClick={() => toggleClient(group.clientKey)}
              aria-expanded={!isCollapsed}
              className="flex w-full flex-wrap items-center justify-between gap-3 bg-[#f7f9fa] px-5 py-4 text-left transition-colors hover:bg-[#eef3f5]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#182932] text-[#5cd5d9]">
                  <UserCircle size={22} weight="duotone" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--ink-primary)]">
                    {group.clientName}
                  </p>
                  <p className="truncate text-xs text-[var(--ink-muted)]">
                    {[group.clientPhone, group.clientEmail].filter(Boolean).join(" • ") ||
                      "Sem contato informado"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d6e2e7] bg-white px-3 py-1 text-[11px] font-semibold text-[#182932]">
                  <Buildings size={13} weight="duotone" aria-hidden="true" />
                  {group.items.length}{" "}
                  {group.items.length === 1 ? "empreendimento" : "empreendimentos"}
                </span>
                <span className="hidden font-mono text-[11px] text-[var(--ink-muted)] sm:inline">
                  Último: {formatDateTimeBR(group.latestAt)}
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-white text-[var(--ink-secondary)]">
                  {isCollapsed ? <CaretDown size={14} weight="bold" /> : <CaretUp size={14} weight="bold" />}
                </span>
              </div>
            </button>

            {/* Tabela limpa de empreendimentos únicos deste cliente */}
            {!isCollapsed && (
              <div className="overflow-x-auto border-t border-[var(--border-subtle)]">
                <table className="w-full min-w-[820px] text-left text-xs">
                  <thead className="border-b border-[var(--border-subtle)] bg-white text-[var(--ink-muted)]">
                    <tr>
                      <th className="px-5 py-3">Empreendimento / Lote</th>
                      <th className="px-3 py-3">Tipo</th>
                      <th className="px-3 py-3">Valor Anunciado</th>
                      <th className="px-3 py-3">Último contato</th>
                      <th className="px-3 py-3">Responsável</th>
                      <th className="px-3 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {group.items.map(({ primary, duplicateIds, requestCount }) => (
                      <tr key={primary.id} className="hover:bg-[#fafcfd]">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-[var(--ink-primary)]">
                              {primary.developmentName}
                            </p>
                            {requestCount > 1 && (
                              <span
                                title={`${requestCount} solicitações agrupadas para este empreendimento`}
                                className="rounded-md bg-[#e6f7f8] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#182932]"
                              >
                                {requestCount}×
                              </span>
                            )}
                          </div>
                          {primary.lotLabel && (
                            <p className="text-[11px] text-[var(--ink-muted)]">
                              {primary.lotLabel}
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-3">
                          {INTEREST_TYPE_LABELS[primary.interestType]}
                        </td>
                        <td className="px-3 py-3">
                          {formatCurrencyBRL(primary.announcedPrice)}
                        </td>
                        <td className="px-3 py-3 font-mono text-[11px] text-[var(--ink-muted)]">
                          {formatDateTimeBR(primary.createdAt)}
                        </td>
                        <td className="px-3 py-3">
                          <Select
                            aria-label="Direcionar para parceiro responsável"
                            value={primary.partnerId || ""}
                            onChange={(e) => {
                              const partnerVal = e.target.value || undefined;
                              for (const id of duplicateIds) {
                                updateInterestStatus(id, primary.status, partnerVal);
                              }
                            }}
                            className="rounded-md border border-[var(--border-strong)] bg-white px-2 py-1 text-xs"
                          >
                            <option value="">{primary.partnerName || "Definir parceiro"}</option>
                            {realEstatePartners.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.name} ({p.company})
                              </option>
                            ))}
                          </Select>
                        </td>
                        <td className="px-3 py-3">
                          <Select
                            aria-label="Atualizar status do interesse"
                            value={primary.status}
                            onChange={(e) => {
                              const nextStatus = e.target.value as InterestPipelineStatus;
                              for (const id of duplicateIds) {
                                updateInterestStatus(id, nextStatus);
                              }
                            }}
                            className="rounded-md border border-[var(--border-strong)] bg-white px-2 py-1 text-xs font-semibold"
                          >
                            {Object.entries(INTEREST_STATUS_LABELS).map(([k, lbl]) => (
                              <option key={k} value={k}>
                                {lbl}
                              </option>
                            ))}
                          </Select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
