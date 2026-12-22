"use client";

import React, { useState } from "react";
import { Select } from "@/components/ui/CustomSelect";
import { DATA_REQUEST_DEADLINE_DAYS, DATA_REQUEST_TYPES } from "@/lib/dataRequestTypes";

const field =
  "w-full min-h-[44px] rounded-xl border border-[var(--border-strong)] bg-white px-3.5 py-2.5 text-sm text-[var(--ink-primary)] outline-none focus:border-[var(--accent-primary)]";

export function DataRequestForm() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", type: "exclusao", message: "" });
  const [confirmed, setConfirmed] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [protocol, setProtocol] = useState("");

  const set = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSending(true);
    try {
      const res = await fetch("/api/privacy/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, confirmed }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; protocol?: string; error?: string } | null;
      if (data?.ok && data.protocol) setProtocol(data.protocol);
      else setError(data?.error || "Não foi possível enviar o pedido.");
    } catch {
      setError("Sem conexão. Tente novamente.");
    }
    setSending(false);
  };

  if (protocol) {
    return (
      <div role="status" className="rounded-xl bg-[var(--surface-canvas)] p-5 text-sm">
        <p className="font-bold text-[var(--ink-primary)]">Pedido registrado.</p>
        <p className="mt-2">
          Anote o protocolo <strong>{protocol}</strong>. Vamos confirmar que o pedido é seu e responder em até{" "}
          {DATA_REQUEST_DEADLINE_DAYS} dias pelo e-mail informado.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4 text-sm">
      <label className="block font-semibold text-[var(--ink-primary)]">
        O que você quer pedir
        <Select value={form.type} onChange={set("type")} className={`mt-1.5 ${field}`} aria-label="O que você quer pedir">
          {Object.entries(DATA_REQUEST_TYPES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </label>
      <label className="block font-semibold text-[var(--ink-primary)]">
        Nome completo
        <input required value={form.name} onChange={set("name")} autoComplete="name" className={`mt-1.5 ${field}`} />
      </label>
      <label className="block font-semibold text-[var(--ink-primary)]">
        E-mail usado no cadastro
        <input required type="email" value={form.email} onChange={set("email")} autoComplete="email" className={`mt-1.5 ${field}`} />
      </label>
      <label className="block font-semibold text-[var(--ink-primary)]">
        WhatsApp (opcional)
        <input type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" className={`mt-1.5 ${field}`} />
      </label>
      <label className="block font-semibold text-[var(--ink-primary)]">
        Detalhes (opcional)
        <textarea value={form.message} onChange={set("message")} rows={3} maxLength={1500} className={`mt-1.5 ${field}`} />
      </label>
      <label className="flex items-start gap-2.5 text-[var(--ink-secondary)]">
        <input type="checkbox" required checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-1" />
        Declaro que sou o titular desses dados ou seu representante.
      </label>
      {error && (
        <p role="alert" className="text-red-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={sending}
        className="min-h-[46px] w-full rounded-xl bg-[var(--surface-strong)] px-5 font-bold text-white disabled:opacity-60"
      >
        {sending ? "Enviando..." : "Enviar pedido"}
      </button>
    </form>
  );
}
