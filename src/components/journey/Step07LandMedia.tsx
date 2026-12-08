"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Trash,
  VideoCamera,
  WarningCircle,
} from "@phosphor-icons/react";
import { usePlatform } from "@/context/PlatformContext";
import { LAND_MEDIA_LABELS } from "@/lib/seedData";
import { readFileAsDataUrl } from "@/lib/integrations";
import type { LandMediaCategory, UploadedFileRecord } from "@/types/platform";

export function Step07LandMedia() {
  const { activeJourney, updateActiveJourney, goToStep } = usePlatform();
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState<string | null>(null);

  const ownsLand = activeJourney.land.ownershipStatus === "JA_POSSUI";
  const media = activeJourney.landMedia;

  const handleUpload = async (
    category: LandMediaCategory,
    fileList: FileList | null
  ) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(category);
    setError(null);
    try {
      const added: UploadedFileRecord[] = [];
      for (const file of Array.from(fileList)) {
        const dataUrl =
          file.size <= 4_500_000 ? await readFileAsDataUrl(file) : undefined;
        added.push({
          id: `med-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          category,
          fileName: file.name,
          fileSize: file.size,
          mimeType: file.type || "image/jpeg",
          dataUrl,
          uploadedAt: new Date().toISOString(),
        });
      }
      updateActiveJourney(
        (prev) => ({
          ...prev,
          landMedia: [...prev.landMedia, ...added],
        }),
        `Enviou ${added.length} mídia(s) do terreno (${LAND_MEDIA_LABELS[category]})`
      );
    } catch {
      setError("Falha ao processar o arquivo de mídia.");
    } finally {
      setUploading(null);
    }
  };

  const removeMedia = (id: string) => {
    updateActiveJourney((prev) => ({
      ...prev,
      landMedia: prev.landMedia.filter((m) => m.id !== id),
    }));
  };

  const handleContinue = () => {
    setError(null);
    goToStep(8);
  };

  return (
    <section aria-labelledby="step-07-heading" className="space-y-6">
      <div className="border-b border-[var(--border-subtle)] pb-5">
        <span className="text-xs font-medium text-[var(--ink-muted)]">
          Etapa 07 de 12 (Opcional)
        </span>
        <h1
          id="step-07-heading"
          className="mt-1.5 text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl"
        >
          Queremos conhecer o terreno onde sua casa será construída.
        </h1>
        <p className="mt-2 max-w-[64ch] text-sm text-[var(--ink-secondary)]">
          Envie fotos pelo computador ou diretamente pela câmera do celular (JPG, JPEG, PNG, WEBP ou
          vídeos compatíveis). O envio é opcional nesta etapa e você pode complementar depois.
        </p>
      </div>

      {!ownsLand && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
          <WarningCircle size={18} weight="fill" className="mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />
          <span>
            Como você ainda está procurando terreno, não é obrigatório enviar fotos agora. Esta
            etapa ficará marcada como <strong>pendente</strong> no mapa até que o lote seja
            escolhido e as imagens estejam disponíveis.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {(Object.keys(LAND_MEDIA_LABELS) as LandMediaCategory[]).map((cat) => {
          const isVideo = cat === "video";
          const items = media.filter((m) => m.category === cat);
          return (
            <div
              key={cat}
              className="rounded-xl border border-[var(--border-subtle)] bg-white p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--ink-primary)]">
                  {LAND_MEDIA_LABELS[cat]}
                </span>
                <label className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-canvas)] px-3 py-1 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--accent-primary)]">
                  {isVideo ? (
                    <VideoCamera size={15} aria-hidden="true" />
                  ) : (
                    <Camera size={15} aria-hidden="true" />
                  )}
                  <span>{uploading === cat ? "Enviando..." : "Adicionar"}</span>
                  <input
                    type="file"
                    multiple
                    accept={isVideo ? "video/*" : "image/jpeg,image/png,image/webp"}
                    capture={isVideo ? undefined : "environment"}
                    onChange={(e) => void handleUpload(cat, e.target.files)}
                    className="sr-only"
                  />
                </label>
              </div>

              {items.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="group relative overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)]"
                    >
                      {item.dataUrl && item.mimeType.startsWith("image/") ? (
                        <img
                          src={item.dataUrl}
                          alt={item.fileName}
                          className="aspect-square w-full object-cover"
                        />
                      ) : (
                        <div className="flex aspect-square items-center justify-center p-2 text-center text-[10px] text-[var(--ink-secondary)]">
                          {item.fileName}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => removeMedia(item.id)}
                        aria-label={`Remover ${item.fileName}`}
                        className="absolute top-1 right-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/75 text-white hover:bg-red-700"
                      >
                        <Trash size={12} aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-[var(--border-subtle)] pt-5 sm:flex-row sm:items-center">
        <button
          type="button"
          onClick={() => goToStep(6)}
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
          {media.length > 0 ? "Continuar" : "Avançar sem fotos por enquanto"}
        </button>
      </div>
    </section>
  );
}
