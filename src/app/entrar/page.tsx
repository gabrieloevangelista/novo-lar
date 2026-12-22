"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Eye,
  EyeSlash,
  LockKey,
  ShieldCheck,
  SignOut,
} from "@phosphor-icons/react";
import { BrandLogo } from "@/components/BrandLogo";
import { usePlatform } from "@/context/PlatformContext";

interface ClientUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  createdAt: string;
}

function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "NL";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function EntrarContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { updateActiveJourney } = usePlatform();

  const initialMode = searchParams.get("modo") === "cadastro" ? "register" : "login";

  const [mode, setMode] = useState<"login" | "register" | "forgot">(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [lgpdAccepted, setLgpdAccepted] = useState(false);
  const [honeypotWebsite, setHoneypotWebsite] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotMessage, setForgotMessage] = useState<string | null>(null);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<ClientUser | null>(null);

  useEffect(() => {
    setMode(searchParams.get("modo") === "cadastro" ? "register" : "login");
    setError(null);
  }, [searchParams]);

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { user?: ClientUser | null } | null) => {
        if (data?.user) setCurrentUser(data.user);
      })
      .catch(() => {
        // silencioso
      });
  }, []);

  const syncUserToJourney = (user: ClientUser) => {
    updateActiveJourney((prev) => ({
      ...prev,
      client: {
        ...prev.client,
        fullName: prev.client.fullName || user.fullName,
        email: prev.client.email || user.email,
        whatsapp: prev.client.whatsapp || user.phone,
        lgpdAccepted: true,
        lgpdAcceptedAt: prev.client.lgpdAcceptedAt || new Date().toISOString(),
      },
    }));
    window.dispatchEvent(new Event("novolar-auth-changed"));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setForgotMessage(null);
    setDevResetUrl(null);

    if (mode === "forgot") {
      setSubmitting(true);
      try {
        const res = await fetch("/api/auth/forgot-password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, website: honeypotWebsite }),
        });
        const data = (await res.json()) as {
          message?: string;
          error?: string;
          devResetUrl?: string;
        };
        if (!res.ok) {
          setError(data.error || "Não foi possível enviar o link de recuperação.");
          return;
        }
        setForgotMessage(
          data.message || "Enviamos as instruções de recuperação para o seu e-mail."
        );
        if (data.devResetUrl) {
          setDevResetUrl(data.devResetUrl);
        }
      } catch {
        setError("Falha de conexão. Tente novamente.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === "register" && password !== confirmPassword) {
      setError("As senhas não coincidem. Verifique e tente novamente.");
      return;
    }

    setSubmitting(true);

    try {
      const endpoint = mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register"
          ? { fullName, email, phone, password, lgpdAccepted, website: honeypotWebsite }
          : { email, password, website: honeypotWebsite };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { user?: ClientUser; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error || "Não foi possível autenticar. Verifique seus dados.");
        return;
      }

      syncUserToJourney(data.user);
      setCurrentUser(data.user);
      router.push("/jornada");
    } catch {
      setError("Falha de conexão ao autenticar. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setCurrentUser(null);
    window.dispatchEvent(new Event("novolar-auth-changed"));
  };

  const switchMode = (nextMode: "login" | "register" | "forgot") => {
    setMode(nextMode);
    setError(null);
    setForgotMessage(null);
    setDevResetUrl(null);
  };

  return (
    <div className="grid min-h-[100dvh] grid-cols-1 bg-white lg:grid-cols-12">
      {/* Lado esquerdo: Fotografia editorial em tela cheia de casa de campo (proporção 7/12) */}
      <aside className="revo-photo-wrap relative hidden overflow-hidden bg-[#182932] lg:col-span-7 lg:flex lg:flex-col lg:justify-between">
        <img
          src="/images/hero-casa-minimalista.jpg"
          alt="Residência contemporânea de alto padrão no campo"
          className="revo-photo absolute inset-0 h-full w-full object-cover"
        />

        {/* Gradiente editorial suave para legibilidade */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0d1920]/85 via-[#12222b]/30 to-[#0d1920]/50"
        />

        {/* Topo com logo clicável */}
        <div className="relative z-10 flex items-center justify-between p-10">
          <Link href="/" className="inline-flex items-center text-white transition hover:opacity-90">
            <BrandLogo size={36} animated />
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md transition hover:bg-white/20"
          >
            <ArrowLeft size={13} aria-hidden="true" />
            Voltar ao site
          </Link>
        </div>

        {/* Base editorial sobre a foto */}
        <div className="relative z-10 max-w-lg p-10 text-white">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-[11px] font-medium text-[#5cd5d9] backdrop-blur-md">
            <ShieldCheck size={14} weight="duotone" aria-hidden="true" />
            Acesso gratuito • Protegido pela LGPD
          </span>

          <h2 className="mt-4 text-3xl leading-tight tracking-tight text-white xl:text-4xl">
            Do terreno ideal ao seu projeto de alto padrão no campo.
          </h2>

          <p className="mt-3 text-sm leading-relaxed text-white/80">
            Salve loteamentos favoritos, organize sua viabilidade financeira e conecte-se ao seu
            arquiteto de confiança em um ambiente seguro e privativo.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-white/15 pt-4 text-[11px] text-white/75">
            <span className="inline-flex items-center gap-1.5">
              <LockKey size={14} className="text-[#5cd5d9]" aria-hidden="true" />
              Criptografia scrypt & cookies HttpOnly
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle size={14} className="text-[#5cd5d9]" aria-hidden="true" />
              Lei nº 13.709/2018 (LGPD)
            </span>
          </div>
        </div>
      </aside>

      {/* Lado direito: Formulário compacto, refinado e proporcional (5/12) */}
      <main className="flex flex-col justify-between bg-white px-6 py-7 sm:px-10 lg:col-span-5 lg:px-12 lg:py-9">
        {/* Cabeçalho mobile */}
        <div className="flex items-center justify-between lg:justify-end">
          <Link href="/" className="inline-flex items-center text-[#182932] lg:hidden">
            <BrandLogo size={30} />
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-[#182932]"
          >
            <ArrowLeft size={13} aria-hidden="true" />
            Voltar ao início
          </Link>
        </div>

        {/* Conteúdo centralizado com largura refinada (max-w-[356px]) */}
        <div className="mx-auto my-8 w-full max-w-[356px]">
          {currentUser ? (
            <div className="space-y-6">
              <div className="flex flex-col items-center text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#5cd5d9]/60 bg-[#182932] text-lg font-semibold tracking-tight text-white shadow-sm">
                  {getUserInitials(currentUser.fullName)}
                </div>

                <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                  <CheckCircle size={12} weight="fill" aria-hidden="true" />
                  Sessão ativa
                </span>

                <h1 className="mt-2 text-xl tracking-[-0.02em] text-[#182932]">
                  {currentUser.fullName}
                </h1>
                <p className="mt-0.5 text-xs text-slate-500">{currentUser.email}</p>
              </div>

              <div className="space-y-2.5 border-t border-slate-100 pt-5">
                <Link
                  href="/jornada"
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#182932] px-4 text-xs font-semibold text-white transition hover:bg-[#101d24]"
                >
                  <span>Continuar minha Jornada</span>
                  <ArrowRight size={14} weight="bold" aria-hidden="true" />
                </Link>

                <Link
                  href="/conta/conectar"
                  className="flex h-10 w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-[#182932] transition hover:border-[#182932]/40 hover:bg-slate-50"
                >
                  Conectar Claude ou ChatGPT
                </Link>

                <Link
                  href="/terrenos"
                  className="flex h-10 w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-[#182932] transition hover:border-[#182932]/40 hover:bg-slate-50"
                >
                  Explorar loteamentos
                </Link>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-slate-500 transition hover:bg-red-50 hover:text-red-700"
                >
                  <SignOut size={14} aria-hidden="true" />
                  <span>Sair da conta</span>
                </button>
              </div>
            </div>
          ) : (
            <div>
              {/* Seletor minimalista Entrar vs Cadastrar */}
              <div className="grid grid-cols-2 rounded-lg border border-slate-200/80 bg-[#f6f8fa] p-1">
                <button
                  type="button"
                  onClick={() => switchMode("login")}
                  className={`h-8 rounded-md text-xs font-medium transition-all ${
                    mode === "login"
                      ? "bg-[#182932] text-white shadow-xs"
                      : "text-slate-600 hover:text-[#182932]"
                  }`}
                >
                  Entrar
                </button>
                <button
                  type="button"
                  onClick={() => switchMode("register")}
                  className={`h-8 rounded-md text-xs font-medium transition-all ${
                    mode === "register"
                      ? "bg-[#182932] text-white shadow-xs"
                      : "text-slate-600 hover:text-[#182932]"
                  }`}
                >
                  Cadastrar
                </button>
              </div>

              <div className="mt-6">
                <h1 className="text-2xl tracking-[-0.025em] text-[#182932]">
                  {mode === "login"
                    ? "Entrar na sua conta"
                    : mode === "register"
                      ? "Criar conta gratuita"
                      : "Recuperar senha"}
                </h1>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  {mode === "login"
                    ? "Acesse com seu e-mail e senha para retomar sua jornada."
                    : mode === "register"
                      ? "Preencha seus dados abaixo para salvar seu planejamento com segurança."
                      : "Informe o e-mail cadastrado para receber um link seguro de redefinição."}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
                {/* Campo honeypot invisível para bloquear preenchimento automatizado por bots */}
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  value={honeypotWebsite}
                  onChange={(e) => setHoneypotWebsite(e.target.value)}
                  className="hidden"
                />
                {mode === "register" && (
                  <>
                    <div>
                      <label
                        htmlFor="auth-name"
                        className="mb-1 block text-[11px] font-medium text-slate-600"
                      >
                        Nome completo
                      </label>
                      <input
                        id="auth-name"
                        type="text"
                        required
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Seu nome completo"
                        className="h-10 w-full rounded-lg border border-slate-200 bg-[#f9fbfc] px-3 text-[13px] text-[#182932] placeholder:text-slate-400 transition focus:border-[#182932] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#182932]/10"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="auth-phone"
                        className="mb-1 block text-[11px] font-medium text-slate-600"
                      >
                        WhatsApp <span className="text-slate-400">(opcional)</span>
                      </label>
                      <input
                        id="auth-phone"
                        type="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="(11) 99999-9999"
                        className="h-10 w-full rounded-lg border border-slate-200 bg-[#f9fbfc] px-3 text-[13px] text-[#182932] placeholder:text-slate-400 transition focus:border-[#182932] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#182932]/10"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="mb-1 block text-[11px] font-medium text-slate-600"
                  >
                    E-mail
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="voce@exemplo.com.br"
                    className="h-10 w-full rounded-lg border border-slate-200 bg-[#f9fbfc] px-3 text-[13px] text-[#182932] placeholder:text-slate-400 transition focus:border-[#182932] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#182932]/10"
                  />
                </div>

                {mode !== "forgot" && (
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label
                        htmlFor="auth-password"
                        className="block text-[11px] font-medium text-slate-600"
                      >
                        Senha
                      </label>
                      {mode === "login" && (
                        <button
                          type="button"
                          onClick={() => switchMode("forgot")}
                          className="text-[11px] font-medium text-[#182932]/80 transition hover:text-[#182932] hover:underline"
                        >
                          Esqueci minha senha
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={8}
                        autoComplete={mode === "register" ? "new-password" : "current-password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={
                          mode === "register" ? "Mínimo de 8 caracteres" : "Digite sua senha"
                        }
                        className="h-10 w-full rounded-lg border border-slate-200 bg-[#f9fbfc] pr-10 pl-3 text-[13px] text-[#182932] placeholder:text-slate-400 transition focus:border-[#182932] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#182932]/10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                        title={showPassword ? "Ocultar senha" : "Ver senha"}
                        className="absolute top-1/2 right-1.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-[#182932]"
                      >
                        {showPassword ? <EyeSlash size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                )}

                {mode === "register" && (
                  <div>
                    <label
                      htmlFor="auth-confirm-password"
                      className="mb-1 block text-[11px] font-medium text-slate-600"
                    >
                      Confirmar senha
                    </label>
                    <div className="relative">
                      <input
                        id="auth-confirm-password"
                        type={showConfirmPassword ? "text" : "password"}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Repita sua senha"
                        className="h-10 w-full rounded-lg border border-slate-200 bg-[#f9fbfc] pr-10 pl-3 text-[13px] text-[#182932] placeholder:text-slate-400 transition focus:border-[#182932] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#182932]/10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((v) => !v)}
                        aria-label={
                          showConfirmPassword
                            ? "Ocultar confirmação de senha"
                            : "Mostrar confirmação de senha"
                        }
                        title={showConfirmPassword ? "Ocultar senha" : "Ver senha"}
                        className="absolute top-1/2 right-1.5 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-[#182932]"
                      >
                        {showConfirmPassword ? <EyeSlash size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>
                )}

                {mode === "register" && (
                  <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200/80 bg-[#f9fbfc] p-2.5 text-[11px] leading-relaxed text-slate-600">
                    <input
                      type="checkbox"
                      checked={lgpdAccepted}
                      onChange={(e) => setLgpdAccepted(e.target.checked)}
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#182932]"
                    />
                    <span>
                      Concordo com a{" "}
                      <Link
                        href="/privacidade"
                        target="_blank"
                        className="font-medium text-[#182932] underline underline-offset-2"
                      >
                        Política de Privacidade (LGPD)
                      </Link>{" "}
                      e os{" "}
                      <Link
                        href="/termos"
                        target="_blank"
                        className="font-medium text-[#182932] underline underline-offset-2"
                      >
                        Termos de Uso
                      </Link>
                      .
                    </span>
                  </label>
                )}

                {forgotMessage && (
                  <div
                    role="status"
                    className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800"
                  >
                    <p>{forgotMessage}</p>
                    {devResetUrl && (
                      <Link
                        href={devResetUrl}
                        className="inline-flex items-center gap-1 font-semibold text-[#182932] underline"
                      >
                        Abrir link de redefinição (ambiente local)
                        <ArrowRight size={12} aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                )}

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
                  <span>
                    {submitting
                      ? "Processando..."
                      : mode === "login"
                        ? "Entrar"
                        : mode === "register"
                          ? "Criar conta gratuita"
                          : "Enviar link de recuperação"}
                  </span>
                  <ArrowRight size={14} weight="bold" aria-hidden="true" />
                </button>
              </form>

              {/* Alternância explícita abaixo do botão */}
              <div className="mt-5 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
                {mode === "login" ? (
                  <>
                    Ainda não tem conta?{" "}
                    <button
                      type="button"
                      onClick={() => switchMode("register")}
                      className="font-semibold text-[#182932] underline-offset-2 hover:underline"
                    >
                      Cadastre-se gratuitamente
                    </button>
                  </>
                ) : (
                  <>
                    Já possui uma conta?{" "}
                    <button
                      type="button"
                      onClick={() => switchMode("login")}
                      className="font-semibold text-[#182932] underline-offset-2 hover:underline"
                    >
                      Fazer login
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Rodapé discreto */}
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

export default function EntrarPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-white" />}>
      <EntrarContent />
    </Suspense>
  );
}
