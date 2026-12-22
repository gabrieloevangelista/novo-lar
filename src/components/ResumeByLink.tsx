"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePlatform } from "@/context/PlatformContext";

/** Abre a ficha a partir do link enviado por e-mail (/retomar?token=...). */
export function ResumeByLink() {
  const router = useRouter();
  const { hydrated, resumeJourneyByToken } = usePlatform();
  const [failed, setFailed] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (!hydrated || started.current) return;
    started.current = true;
    const token = new URLSearchParams(window.location.search).get("token") || "";
    resumeJourneyByToken(token).then((ok) => {
      if (ok) router.replace("/jornada");
      else setFailed(true);
    });
  }, [hydrated, resumeJourneyByToken, router]);

  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 px-6 text-center">
      {failed ? (
        <>
          <h1 className="text-xl font-semibold text-[var(--ink-primary)]">Este link não vale mais</h1>
          <p className="max-w-sm text-sm text-[var(--ink-secondary)]">
            O acesso por e-mail dura 30 minutos. Peça um novo link na página inicial.
          </p>
          <Link href="/" className="inline-flex min-h-[44px] items-center rounded-lg bg-[var(--accent-primary)] px-5 text-sm font-semibold text-white">
            Voltar ao início
          </Link>
        </>
      ) : (
        <p role="status" className="text-sm text-[var(--ink-secondary)]">Abrindo sua jornada...</p>
      )}
    </main>
  );
}
