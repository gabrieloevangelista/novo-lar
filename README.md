# Passo a Passo para Construir o Lar dos Sonhos

Plataforma digital de planejamento, qualificação financeira, catálogo imobiliário no interior de São Paulo e acompanhamento da construção.

## Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Motion, Phosphor Icons, fonte `Space Grotesk`
- **Backend / Banco de dados:** Supabase (PostgreSQL, Auth, Storage, RLS) com fallback local automático para desenvolvimento imediato
- **Integrações:** ViaCEP, WhatsApp (`wa.me`), Google Calendar, Google Maps

## Como executar localmente

```bash
pnpm install
pnpm dev
```

Acesse `http://localhost:3000`.

## Configuração do Supabase (Produção)

1. Copie `.env.example` para `.env.local` e preencha `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
2. Execute a migração SQL em [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql) no SQL Editor do seu projeto Supabase.
3. Cadastre os usuários administrativos na tabela `public.admin_users`.

## Rotas principais

- `/` — Página inicial com resumo das 3 jornadas integradas, regiões prioritárias e retomada por protocolo
- `/jornada` — Mapa Visual Interativo (13 estações + ramificações) e preenchimento das etapas 01 a 13
- `/terrenos` — Catálogo Imobiliário com filtros inteligentes, comparativo e formulário "Ainda não encontrei o terreno ideal"
- `/terrenos/[slug]` — Página individual do empreendimento, lotes individuais, favoritos e 3 ações de interesse
- `/admin` — Painel Administrativo autenticado (Dashboard 15 KPIs, Gestão de Leads + Ficha Individual, Gestão de Terrenos/Lotes/Regiões, Interesses Imobiliários e Parceiros)
- `/privacidade` — Política de Privacidade e LGPD
