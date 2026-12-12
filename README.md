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

## Servidor MCP (uso interno da equipe)

Rota `POST /api/mcp` (Streamable HTTP, respostas em JSON). Ferramentas: `listar_empreendimentos`, `consultar_ficha`, `criar_ficha` e `atualizar_ficha`.

- Fica desativada (503) até existir a variável `MCP_ACCESS_TOKEN` na Vercel, com 32 caracteres ou mais. Gere um valor aleatório e guarde só no painel da Vercel.
- Toda chamada exige `Authorization: Bearer <MCP_ACCESS_TOKEN>`. Limites: 60 req/min por IP e 30 req/min por token.
- Consultas, criações e alterações de fichas ficam registradas em `activity_logs` como "Integração MCP", sem dados pessoais no texto.
- O documento do cliente sai mascarado. Nada de argumentos vai para o log de erros.
- Para conectar no Claude: Configurações > Conectores > Adicionar conector personalizado, com a URL `https://<domínio>/api/mcp` e o cabeçalho `Authorization: Bearer <token>` (em clientes que pedem só a URL, use o Claude Code: `claude mcp add --transport http novo-lar https://<domínio>/api/mcp --header "Authorization: Bearer <token>"`).
