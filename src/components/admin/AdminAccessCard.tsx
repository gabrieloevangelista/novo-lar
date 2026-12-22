"use client";

import React, { useState } from "react";

/** Cria outro acesso ao painel ou troca a senha de um e-mail já cadastrado. */
export function AdminAccessCard() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
    if (data?.ok) {
      setPassword("");
      setMessage("Acesso salvo.");
    } else setMessage(data?.error || "Não foi possível salvar.");
  };

  const field = "min-h-[40px] w-full rounded-lg border border-[var(--border-strong)] px-3 text-xs";

  return (
    <details className="rounded-2xl border border-[var(--border-subtle)] bg-white p-5">
      <summary className="cursor-pointer text-sm font-bold text-[var(--ink-primary)]">
        Acessos do painel
      </summary>
      <form onSubmit={save} className="mt-4 grid max-w-xl grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <input type="email" required aria-label="E-mail" placeholder="E-mail" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        <input type="password" required aria-label="Nova senha" placeholder="Nova senha (10+)" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
        <button type="submit" className="min-h-[40px] rounded-lg bg-[#182932] px-4 text-xs font-semibold text-white">
          Salvar
        </button>
      </form>
      {message && <p role="status" className="mt-2 text-xs font-semibold">{message}</p>}
    </details>
  );
}
