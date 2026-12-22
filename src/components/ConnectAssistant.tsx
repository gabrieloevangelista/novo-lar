"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";

const STEPS: Array<{ name: string; steps: string[] }> = [
  {
    name: "No Claude",
    steps: [
      "Abra Configurações e depois Conectores.",
      "Escolha Adicionar conector personalizado.",
      "Nome: Novo Lar. Em URL, cole o seu link.",
      "Numa conversa, ative o conector e escreva: quero preencher minha jornada da Novo Lar.",
    ],
  },
  {
    name: "No ChatGPT",
    steps: [
      "Abra Configurações, Apps e conectores, e ative o modo desenvolvedor.",
      "Crie um app com o nome Novo Lar e cole o seu link em URL do servidor MCP.",
      "Autenticação: nenhuma. Se pedir ícone, baixe o nosso abaixo.",
      "Numa conversa, selecione o app e escreva: quero preencher minha jornada da Novo Lar.",
    ],
  },
];

export function ConnectAssistant() {
  const [url, setUrl] = useState("");
  const [hasLink, setHasLink] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/account/mcp", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { hasLink?: boolean }) => setHasLink(Boolean(data.hasLink)))
      .catch(() => undefined);
  }, []);

  const generate = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/account/mcp", { method: "POST" });
      const data = (await res.json()) as { url?: string; error?: string };
      if (data.url) {
        setUrl(data.url);
        setHasLink(true);
      } else setMessage(data.error || "Não foi possível gerar o link.");
    } catch {
      setMessage("Sem conexão com o servidor. Tente novamente.");
    }
    setBusy(false);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copiado.");
    } catch {
      setMessage("Selecione o link e copie.");
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[var(--surface-canvas)]">
      <AppHeader />
      <main className="mx-auto max-w-[640px] space-y-5 px-4 py-10">
        <div>
          <h1 className="text-2xl font-bold text-[var(--ink-primary)]">Preencha conversando</h1>
          <p className="mt-2 text-sm text-[var(--ink-secondary)]">
            Conecte o Claude ou o ChatGPT. O assistente pergunta um campo por vez, explica quando precisar
            e salva na sua jornada. O que você escrever na conversa também passa pela empresa do assistente.
          </p>
        </div>

        <section className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-white p-5">
          <h2 className="text-sm font-bold text-[var(--ink-primary)]">Seu link pessoal</h2>
          {url ? (
            <>
              <input
                readOnly
                value={url}
                aria-label="Seu link pessoal"
                onFocus={(e) => e.target.select()}
                className="w-full rounded-lg border border-[var(--border-strong)] px-3 py-2.5 font-mono text-xs"
              />
              <button type="button" onClick={copy} className="min-h-[44px] rounded-lg bg-[var(--accent-primary)] px-5 text-sm font-semibold text-white">
                Copiar link
              </button>
              <p className="text-xs text-[var(--ink-muted)]">
                Guarde agora: ele não aparece de novo. Não compartilhe, quem tiver o link preenche em seu nome.
              </p>
            </>
          ) : (
            <>
              <button type="button" onClick={generate} disabled={busy} className="min-h-[44px] rounded-lg bg-[var(--accent-primary)] px-5 text-sm font-semibold text-white disabled:opacity-60">
                {hasLink ? "Gerar um link novo" : "Gerar meu link"}
              </button>
              {hasLink && <p className="text-xs text-[var(--ink-muted)]">Gerar um novo desativa o anterior.</p>}
            </>
          )}
          {message && <p role="status" className="text-xs font-semibold">{message}</p>}
        </section>

        {STEPS.map((group) => (
          <details key={group.name} className="rounded-xl border border-[var(--border-subtle)] bg-white p-5">
            <summary className="cursor-pointer text-sm font-bold text-[var(--ink-primary)]">{group.name}</summary>
            <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-[var(--ink-secondary)]">
              {group.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </details>
        ))}

        <div className="flex flex-wrap gap-4 text-sm font-semibold">
          <a href="/apple-touch-icon.png" download="novo-lar.png" className="underline underline-offset-4">
            Baixar o ícone
          </a>
          <Link href="/entrar" className="underline underline-offset-4">
            Voltar para a conta
          </Link>
        </div>
      </main>
    </div>
  );
}
