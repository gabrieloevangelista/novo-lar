"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  CheckCircle,
  Compass,
  FileArrowUp,
  FileText,
  Trash,
  UsersThree,
  WhatsappLogo,
} from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import { PROJECT_CATEGORY_LABELS } from "@/lib/seedData";
import { buildWhatsAppUrl, readFileAsDataUrl } from "@/lib/integrations";
import type { ProjectCategory, UploadedFileRecord } from "@/types/platform";

export function Step04Projects() {
  const { activeJourney, technicalPartners, updateActiveJourney, goToStep } =
    usePlatform();
  const [uploadingCat, setUploadingCat] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const proj = activeJourney.projects;
  const activePartners = [...technicalPartners.filter((p) => p.active)].sort((a, b) => {
    const aIsArch = /arquitet/i.test(a.specialty) ? 0 : 1;
    const bIsArch = /arquitet/i.test(b.specialty) ? 0 : 1;
    return aIsArch - bIsArch;
  });

  const setHasProject = (hasProject: boolean) => {
    setError(null);
    updateActiveJourney(
      (prev) => ({
        ...prev,
        projects: { ...prev.projects, hasProject },
      }),
      hasProject ? "Informou que já possui projeto" : "Informou que ainda não possui projeto"
    );
  };

  const handleFileUpload = async (
    category: ProjectCategory,
    fileList: FileList | null
  ) => {
    if (!fileList || fileList.length === 0) return;
    setUploadingCat(category);
    setError(null);
    try {
      const added: UploadedFileRecord[] = [];
      for (const file of Array.from(fileList)) {
        const dataUrl =
          file.size <= 3_500_000 ? await readFileAsDataUrl(file) : undefined;
        added.push({
          id: `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          category,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type || "application/octet-stream",
          dataUrl,
          uploadedAt: new Date().toISOString(),
        });
      }
      updateActiveJourney(
        (prev) => ({
          ...prev,
          projects: {
            ...prev.projects,
            hasProject: true,
            files: [...prev.projects.files, ...added],
          },
        }),
        `Enviou ${added.length} arquivo(s) de projeto (${PROJECT_CATEGORY_LABELS[category].label})`
      );
    } catch {
      setError("Não foi possível ler um dos arquivos selecionados.");
    } finally {
      setUploadingCat(null);
    }
  };

  const removeFile = (fileId: string) => {
    updateActiveJourney((prev) => ({
      ...prev,
      projects: {
        ...prev.projects,
        files: prev.projects.files.filter((f) => f.id !== fileId),
      },
    }));
  };

  const requestPartnerIndication = (partnerId?: string) => {
    updateActiveJourney(
      (prev) => {
        const nextIds =
          partnerId && !prev.projects.requestedTechnicalPartnerIds.includes(partnerId)
            ? [...prev.projects.requestedTechnicalPartnerIds, partnerId]
            : prev.projects.requestedTechnicalPartnerIds;
        return {
          ...prev,
          projects: {
            ...prev.projects,
            hasProject: false,
            requestedTechnicalPartnerIds:
              nextIds.length > 0 ? nextIds : ["indication-general"],
          },
        };
      },
      "Solicitou indicação de profissional técnico para projetos"
    );
  };

  const handleContinue = () => {
    if (proj.hasProject === null) {
      setError("Informe se você já possui os projetos ou se precisa de indicação técnica.");
      return;
    }
    if (proj.hasProject === true && proj.files.length === 0) {
      setError("Envie ao menos um arquivo de projeto ou selecione 'Não tenho projeto ainda'.");
      return;
    }
    goToStep(5);
  };

  return (
    <section aria-labelledby="step-04-heading" className="space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <span className="text-xs font-medium text-[var(--ink-muted)]">
          Etapa 04 de 12 • Arquitetura e Projeto
        </span>
        <h1
          id="step-04-heading"
          className="mt-1.5 text-2xl tracking-tight text-[var(--ink-primary)] sm:text-3xl"
        >
          O primeiro passo técnico é o seu arquiteto de confiança.
        </h1>
        <p className="mt-2 max-w-[66ch] text-sm leading-relaxed text-[var(--ink-secondary)]">
          Em obras residenciais de alto padrão, o arquiteto atua como curador do seu projeto:
          estuda o terreno e as normas do condomínio, traduz o seu estilo de vida em planta e
          recomenda construtores e fornecedores parceiros de confiança para a execução.
        </p>

        <div className="mt-4 flex items-start gap-3 rounded-xl border border-[#182932]/12 bg-[#f5f8fa] px-4 py-3 text-xs text-[var(--ink-secondary)]">
          <Compass
            size={18}
            weight="duotone"
            className="mt-0.5 shrink-0 text-[var(--accent-primary)]"
            aria-hidden="true"
          />
          <p className="leading-relaxed">
            <strong className="font-semibold text-[var(--ink-primary)]">
              Fluxo recomendado:
            </strong>{" "}
            Terreno definido → Arquiteto de confiança → Projeto aprovado → Construtor e
            fornecedores indicados pelo arquiteto.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setHasProject(false)}
          aria-pressed={proj.hasProject === false}
          className={`flex items-start gap-3.5 rounded-xl border p-5 text-left transition-all ${
            proj.hasProject === false
              ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent-primary)]"
              : "border-[var(--border-subtle)] bg-white hover:border-[var(--border-strong)]"
          }`}
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white">
            <UsersThree size={20} weight="bold" aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-[var(--ink-primary)]">
                PRECISO DE UM ARQUITETO DE CONFIANÇA
              </p>
              <span className="rounded bg-[#182932] px-1.5 py-0.5 text-[10px] font-semibold text-[#5cd5d9]">
                1º passo
              </span>
            </div>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Conecte-se a arquitetos curados pela Novo Lar, que desenvolvem o projeto e indicam
              construtores e fornecedores homologados.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setHasProject(true)}
          aria-pressed={proj.hasProject === true}
          className={`order-first flex items-start sm:order-none gap-3.5 rounded-xl border p-5 text-left transition-all ${
            proj.hasProject === true
              ? "border-[var(--accent-primary)] bg-[var(--accent-soft)] ring-1 ring-[var(--accent-primary)]"
              : "border-[var(--border-subtle)] bg-white hover:border-[var(--border-strong)]"
          }`}
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--ink-primary)] text-white">
            <FileArrowUp size={20} weight="bold" aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-bold text-[var(--ink-primary)]">
              JÁ TENHO PROJETO ARQUITETÔNICO
            </p>
            <p className="mt-1 text-xs text-[var(--ink-secondary)]">
              Envie seus arquivos em PDF, DWG ou imagem para avançarmos para orçamento e execução
              da obra.
            </p>
          </div>
        </button>
      </div>

      {/* Upload por categoria */}
      {proj.hasProject === true && (
        <div className="space-y-4">
          {(Object.keys(PROJECT_CATEGORY_LABELS) as ProjectCategory[]).map((cat) => {
            const meta = PROJECT_CATEGORY_LABELS[cat];
            const catFiles = proj.files.filter((f) => f.category === cat);

            return (
              <div
                key={cat}
                className={`rounded-xl border p-4 ${
                  meta.priority
                    ? "border-[var(--accent-primary)]/40 bg-[var(--surface-card)]"
                    : "border-[var(--border-subtle)] bg-[var(--surface-canvas)]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[var(--ink-primary)]">
                      {meta.label}
                    </span>
                    {meta.priority && (
                      <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--accent-primary)]">
                        Prioritário
                      </span>
                    )}
                  </div>

                  <label className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-primary)]">
                    <FileArrowUp size={15} aria-hidden="true" />
                    <span>{uploadingCat === cat ? "Carregando..." : "Selecionar arquivos"}</span>
                    <input
                      type="file"
                      multiple
                      accept=".pdf,.dwg,.dxf,.png,.jpg,.jpeg,.webp"
                      onChange={(e) => void handleFileUpload(cat, e.target.files)}
                      className="sr-only"
                    />
                  </label>
                </div>

                {catFiles.length > 0 && (
                  <ul className="mt-3 space-y-2">
                    {catFiles.map((file) => (
                      <li
                        key={file.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-2 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <FileText size={16} className="shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                          <span className="truncate font-medium text-[var(--ink-primary)]">
                            {file.fileName}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-[var(--ink-muted)]">
                            {(file.fileSize / 1024).toFixed(0)} KB
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {file.dataUrl && (
                            <a
                              href={file.dataUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="font-semibold text-[var(--accent-primary)] hover:underline"
                            >
                              Visualizar
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => removeFile(file.id)}
                            aria-label={`Remover ${file.fileName}`}
                            className="p-1 text-[var(--ink-muted)] hover:text-red-700"
                          >
                            <Trash size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Vitrine de Profissionais Parceiros */}
      {proj.hasProject === false && (
        <div className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-5">
          <div>
            <h2 className="text-base text-[var(--ink-primary)]">
              Arquitetos e Parceiros Técnicos Recomendados
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
              Comece escolhendo ou solicitando a indicação de um arquiteto de confiança. Além de
              desenvolver o projeto, ele orientará a escolha dos construtores e fornecedores
              parceiros ideais para o padrão da sua residência.
            </p>
          </div>

          {activePartners.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {activePartners.map((partner) => {
                const requested = proj.requestedTechnicalPartnerIds.includes(partner.id);
                const waUrl = buildWhatsAppUrl(
                  partner.whatsapp,
                  `Olá ${partner.name}, estou planejando minha construção pela plataforma Novo Lar.`
                );
                return (
                  <div
                    key={partner.id}
                    className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-white p-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-[var(--ink-primary)]">{partner.name}</p>
                      <p className="text-xs font-semibold text-[var(--accent-primary)]">
                        {partner.specialty}
                      </p>
                      {partner.presentation && (
                        <p className="mt-2 text-xs text-[var(--ink-secondary)]">
                          {partner.presentation}
                        </p>
                      )}
                      {partner.portfolioUrl && (
                        <a
                          href={partner.portfolioUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-block text-xs font-semibold text-[var(--accent-primary)] underline"
                        >
                          Ver portfólio
                        </a>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => requestPartnerIndication(partner.id)}
                        className={`min-h-[40px] flex-1 rounded-lg px-3 py-2 text-xs font-semibold ${
                          requested
                            ? "bg-[var(--accent-soft)] text-[var(--accent-primary)]"
                            : "bg-[var(--ink-primary)] text-white"
                        }`}
                      >
                        {requested ? "Indicação solicitada" : "QUERO RECEBER UMA INDICAÇÃO"}
                      </button>
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[var(--border-strong)] px-3 py-2 text-xs font-semibold"
                        >
                          <WhatsappLogo size={15} aria-hidden="true" />
                          WhatsApp
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-white p-5">
              <p className="text-sm font-semibold text-[var(--ink-primary)]">
                Solicitar indicação de arquitetos, engenheiros e projetistas
              </p>
              <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                A equipe conectará você a profissionais cadastrados na administração conforme sua
                região e necessidade.
              </p>
              <button
                type="button"
                onClick={() => requestPartnerIndication()}
                className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[var(--ink-primary)] px-4 py-2 text-xs font-bold uppercase text-white"
              >
                {proj.requestedTechnicalPartnerIds.length > 0 ? (
                  <>
                    <CheckCircle size={16} weight="fill" aria-hidden="true" />
                    Indicação solicitada
                  </>
                ) : (
                  "QUERO RECEBER UMA INDICAÇÃO"
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[var(--border-subtle)] pt-5 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={() => goToStep(3)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-white px-5 py-2.5 text-sm font-semibold"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Voltar
        </button>
        <button
          type="button"
          onClick={handleContinue}
          className="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-[var(--accent-primary)] px-7 py-3 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
        >
          Continuar
        </button>
      </div>
    </section>
  );
}
