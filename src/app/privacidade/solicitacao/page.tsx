import type { Metadata } from "next";
import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { AppFooter } from "@/components/AppFooter";
import { DATA_PROTECTION_OFFICER } from "@/lib/legalEntity";
import { DataRequestForm } from "./DataRequestForm";

export const metadata: Metadata = {
  title: "Excluir ou consultar meus dados | Novo Lar",
  description: "Peça a exclusão, a cópia ou a correção dos seus dados pessoais, conforme a LGPD.",
};

export default function SolicitacaoDadosPage() {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-[var(--surface-canvas)]">
      <AppHeader />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-10">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-white p-6 sm:p-8">
          <h1 className="text-2xl tracking-tight text-[var(--ink-primary)]">Meus dados</h1>
          <p className="mt-2 mb-6 text-sm text-[var(--ink-secondary)]">
            Peça a exclusão, uma cópia ou a correção dos seus dados (Art. 18 da LGPD). É gratuito. Também vale escrever para{" "}
            <a href={`mailto:${DATA_PROTECTION_OFFICER.email}`} className="font-semibold underline">
              {DATA_PROTECTION_OFFICER.email}
            </a>
            . Veja a <Link href="/privacidade" className="font-semibold underline">Política de Privacidade</Link>.
          </p>
          <DataRequestForm />
        </div>
      </main>
      <AppFooter />
    </div>
  );
}
