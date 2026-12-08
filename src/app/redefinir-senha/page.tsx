"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Eye,
  EyeSlash,
  LockKey,
  ShieldCheck,
} from "@phosphor-icons/react";
import { BrandLogo } from "@/components/BrandLogo";

function RedefinirSenhaContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("Link de recuperação inválido. Solicite um novo na tela de login.");
      return;
    }
    if (password.length < 8) {
      setError("A nova senha deve ter pelo menos 8 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setError("As senhas não coincidem. Verifique e tente novamente.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Não foi possível redefinir sua senha.");
        return;
      }
      setDone(true);
    } catch {
      setError("Falha de conexão. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-[100dvh] grid-cols-1 bg-white lg:grid-cols-12">
      {/* Lado esquerdo: mesma estética editorial aprovada */}
      <aside className="revo-photo-wrap relative hidden overflow-hidden bg-[#182932] lg:col-span-7 lg:flex lg:flex-col lg:justify-between">
        <img
          src="/images/hero-casa-minimalista.jpg"
          alt="Residência contemporânea de alto padrão no campo"
          className="revo-photo absolute inset-0 h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0d1920]/85 via-[#12222b]/30 to-[#0d1920]/50"
        />

        <div className="relative z-10 flex items-center justify-between p-10">
          <Link href="/" className="inline-flex items-center text-white transition hover:opacity-90">
            <BrandLogo size={36} animated />
          </Link>
        </div>

        <div className="relative z-10 max-w-lg p-10 text-white">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-[11px] font-medium text-[#5cd5d9] backdrop-blur-md">
            <ShieldCheck size={14} weight="duotone" aria-hidden="true" />
            Recuperação segura de acesso
          </span>
          <h2 className="mt-4 text-3xl leading-tight tracking-tight text-white">
            Defina uma nova senha forte para proteger sua jornada.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-white/80">
            Ao concluir a redefinição, todas as sessões anteriores são encerradas automaticamente
            para sua segurança.
          </p>
        </div>
      </aside>

      {/* Lado direito: Formulário compacto */}
      <main className="flex flex-col justify-between bg-white px-6 py-7 sm:px-10 lg:col-span-5 lg:px-12 lg:py-9">
        <div className="flex items-center justify-between lg:justify-end">
          <Link href="/" className="inline-flex items-center text-[#182932] lg:hidden">
            <BrandLogo size={30} />
          </Link>
          <Link
            href="/entrar"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-[#182932]"
          >
            <ArrowLeft size={13} aria-hidden="true" />
            Voltar ao login
          </Link>
        </div>

        <div className="mx-auto my-8 w-full max-w-[356px]">
          {done ? (
            <div className="space-y-5 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                <CheckCircle size={28} weight="fill" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-2xl tracking-[-0.025em] text-[#182932]">
                  Senha redefinida
                </h1>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  Sua nova senha foi salva com criptografia. Agora você já pode entrar normalmente.
                </p>
              </div>
              <Link
                href="/entrar"
                className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#182932] px-4 text-xs font-semibold text-white transition hover:bg-[#101d24]"
              >
                <span>Ir para o login</span>
                <ArrowRight size={14} weight="bold" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-[#182932]">
                <LockKey size={13} aria-hidden="true" />
                Nova senha
              </div>

              <h1 className="mt-4 text-2xl tracking-[-0.025em] text-[#182932]">
                Criar nova senha
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Escolha uma nova senha com pelo menos 8 caracteres.
              </p>

              <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
                <div>
                  <label
                    htmlFor="reset-password"
                    className="mb-1 block text-[11px] font-medium text-slate-600"
                  >
                    Nova senha
                  </label>
                  <div className="relative">
                    <input
                      id="reset-password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo de 8 caracteres"
                      className="h-10 w-full rounded-lg border border-slate-200 bg-[#f9fbfc] pr-10 pl-3 text-[13px] text-[#182932] placeholder:text-slate-400 transition focus:border-[#182932] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#182932]/10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                      className="absolute top-1/2 right-1.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-[#182932]"
                    >
                      {showPassword ? <EyeSlash size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reset-confirm"
                    className="mb-1 block text-[11px] font-medium text-slate-600"
                  >
                    Confirmar nova senha
                  </label>
                  <div className="relative">
                    <input
                      id="reset-confirm"
                      type={showConfirmPassword ? "text" : "password"}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repita a nova senha"
                      className="h-10 w-full rounded-lg border border-slate-200 bg-[#f9fbfc] pr-10 pl-3 text-[13px] text-[#182932] placeholder:text-slate-400 transition focus:border-[#182932] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#182932]/10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label={
                        showConfirmPassword ? "Ocultar confirmação" : "Mostrar confirmação"
                      }
                      className="absolute top-1/2 right-1.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-[#182932]"
                    >
                      {showConfirmPassword ? <EyeSlash size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-1 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#182932] px-4 text-xs font-semibold text-white transition hover:bg-[#101d24] disabled:opacity-60"
                >
                  <span>{submitting ? "Salvando..." : "Salvar nova senha"}</span>
                  <ArrowRight size={14} weight="bold" aria-hidden="true" />
                </button>
              </form>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-[11px] text-slate-400">
          <span>© {new Date().getFullYear()} Novo Lar</span>
          <div className="flex items-center gap-4">
            <Link href="/privacidade" className="hover:text-[#182932]">
              Privacidade (LGPD)
            </Link>
            <Link href="/termos" className="hover:text-[#182932]">
              Termos de Uso
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function RedefinirSenhaPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-white" />}>
      <RedefinirSenhaContent />
    </Suspense>
  );
}
