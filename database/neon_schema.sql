-- ============================================================================
-- NOVO LAR — A JORNADA PARA O SEU NOVO LAR NO CAMPO
-- Schema PostgreSQL puro pronto para o Console SQL do Neon (neon.tech)
-- ============================================================================

create extension if not exists "pgcrypto";

-- Função auxiliar para atualizar updated_at automaticamente
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Usuários administrativos (autenticação independente da área do cliente)
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  full_name text not null,
  role text not null default 'admin' check (role in ('admin', 'comercial', 'tecnico', 'imobiliario')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Regiões e cidades do catálogo de loteamentos (expansível sem alterar código)
create table if not exists public.regions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  cities text[] not null default '{}',
  is_priority boolean not null default false,
  display_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Clientes (Etapa 01)
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  document text not null default '', -- CPF ou CNPJ
  construction_purpose text check (construction_purpose in ('morar', 'investir')),
  email text not null,
  whatsapp text not null,
  lgpd_accepted boolean not null default false,
  lgpd_accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. Jornadas
create table if not exists public.journeys (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  protocol text unique,
  current_step int not null default 1 check (current_step between 1 and 13),
  completion_percent int not null default 0 check (completion_percent between 0 and 100),
  commercial_status text not null default 'em_andamento',
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Etapas da jornada (13 estações)
create table if not exists public.journey_steps (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references public.journeys(id) on delete cascade,
  step_number int not null check (step_number between 1 and 13),
  status text not null default 'bloqueada' check (
    status in ('concluida', 'atual', 'proxima', 'bloqueada', 'em_analise', 'aguardando_cliente')
  ),
  completed_at timestamptz,
  notes text,
  unique (journey_id, step_number)
);

-- 6. Estrutura financeira (Etapa 02)
create table if not exists public.financial_structures (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null unique references public.journeys(id) on delete cascade,
  modality text not null check (
    modality in ('CAPITAL_PROPRIO', 'FINANCIAMENTO_CAIXA', 'CONSORCIO', 'HOME_EQUITY', 'ORIENTACAO_FINANCEIRA')
  ),
  financial_status text not null default 'DECLARADO' check (
    financial_status in ('DECLARADO', 'EM_ESTRUTURACAO', 'EM_ANALISE', 'VALIDADO')
  ),
  answers jsonb not null default '{}'::jsonb,
  approximate_amount numeric(14, 2),
  requested_consultant_ids uuid[] not null default '{}',
  consultant_indication_requested_at timestamptz,
  updated_at timestamptz not null default now()
);

-- 7. Parceiros imobiliários (corretores, imobiliárias, loteadoras, incorporadoras)
create table if not exists public.real_estate_partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  company text not null default '',
  partner_type text not null check (
    partner_type in ('corretor', 'imobiliaria', 'loteadora', 'incorporadora', 'consultor_comercial')
  ),
  logo_or_photo_url text,
  phone text default '',
  whatsapp text not null,
  email text not null default '',
  served_regions text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 8. Loteamentos e empreendimentos imobiliários
create table if not exists public.developments (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  region_id uuid references public.regions(id) on delete set null,
  city text not null,
  state text not null default 'SP',
  address text default '',
  latitude numeric(10, 7),
  longitude numeric(10, 7),
  distance_from_sp_km int,
  highway_access text[] not null default '{}',
  developer_name text default '',
  partner_id uuid references public.real_estate_partners(id) on delete set null,
  commercial_contact_name text default '',
  commercial_phone text default '',
  commercial_whatsapp text default '',
  website text default '',
  development_type text not null default 'condominio_fechado' check (
    development_type in (
      'condominio_fechado',
      'loteamento_aberto',
      'loteamento_fechado',
      'residencial_alto_padrao',
      'loteamento_lazer',
      'casas_de_campo'
    )
  ),
  land_standard text check (
    land_standard in ('padrao', 'medio', 'alto', 'altissimo', 'ultra_luxo')
  ),
  commercial_status text not null default 'sob_consulta' check (
    commercial_status in ('lancamento', 'em_breve', 'em_comercializacao', 'em_obras', 'revenda', 'sob_consulta')
  ),
  is_new boolean not null default false,
  google_rating numeric(2, 1),
  google_reviews_count int,
  google_maps_url text,
  price_confirmed boolean not null default false,
  starting_price numeric(14, 2),
  min_lot_area_m2 numeric(10, 2),
  max_lot_area_m2 numeric(10, 2),
  payment_conditions text[] not null default '{}',
  payment_summary text default '',
  infrastructure text[] not null default '{}',
  reference_points text[] not null default '{}',
  documentation_reference text default '',
  institutional_presentation_url text,
  masterplan_url text,
  cover_image_url text,
  gallery_images text[] not null default '{}',
  video_urls text[] not null default '{}',
  is_featured_launch boolean not null default false,
  is_active boolean not null default true,
  last_commercial_update timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 9. Lotes individuais
create table if not exists public.lots (
  id uuid primary key default gen_random_uuid(),
  development_id uuid not null references public.developments(id) on delete cascade,
  block text not null,
  lot_number text not null,
  area_m2 numeric(10, 2) not null,
  front_m numeric(8, 2),
  depth_m numeric(8, 2),
  topography text default 'A confirmar',
  internal_location text default '',
  price numeric(14, 2),
  down_payment numeric(14, 2),
  installment_summary text default '',
  condo_fee numeric(10, 2),
  iptu_annual numeric(10, 2),
  availability text not null default 'disponivel' check (
    availability in ('disponivel', 'reservado', 'vendido', 'indisponivel')
  ),
  last_updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- 10. Terreno do cliente ou busca de terreno (Etapa 03)
create table if not exists public.client_lands (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null unique references public.journeys(id) on delete cascade,
  ownership_status text not null check (
    ownership_status in ('JA_POSSUI', 'INTERESSE_CATALOGO', 'EM_BUSCA_DE_TERRENO')
  ),
  cep text,
  street text,
  street_number text,
  no_number boolean not null default false,
  complement text,
  neighborhood text,
  city text,
  state text default 'SP',
  condominium_name text,
  land_standard text check (
    land_standard in ('padrao', 'medio', 'alto', 'altissimo', 'ultra_luxo')
  ),
  block text,
  lot_number text,
  total_area_m2 numeric(10, 2),
  preferred_region text,
  max_budget numeric(14, 2),
  min_area_m2 numeric(10, 2),
  preferred_development_type text,
  gated_preference text,
  purchase_timeline text,
  search_notes text,
  updated_at timestamptz not null default now()
);

-- 11. Consultores financeiros parceiros (Etapa 02)
create table if not exists public.financial_consultants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  company text default '',
  specialty text not null,
  bio text default '',
  photo_url text,
  whatsapp text not null,
  contact_link text default '',
  active boolean not null default true,
  display_order int not null default 0,
  created_at timestamptz not null default now()
);

-- 12. Parceiros técnicos (Etapa 04 — Arquitetos, Engenheiros, Projetistas)
create table if not exists public.technical_partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  specialty text not null check (
    specialty in (
      'Arquiteto',
      'Engenheiro Estrutural',
      'Projetista Hidráulico',
      'Projetista Elétrico',
      'Designer de Interiores'
    )
  ),
  presentation text default '',
  portfolio_url text default '',
  photo_or_logo_url text,
  whatsapp text not null,
  contact_link text default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 13. Solicitações de interesse / contato com corretor
create table if not exists public.purchase_interests (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid references public.journeys(id) on delete set null,
  client_name text not null,
  client_phone text not null default '',
  client_email text not null default '',
  development_id uuid not null references public.developments(id) on delete cascade,
  lot_id uuid references public.lots(id) on delete set null,
  announced_price numeric(14, 2),
  interest_type text not null check (
    interest_type in ('mais_informacoes', 'agendar_visita', 'falar_consultor')
  ),
  partner_id uuid references public.real_estate_partners(id) on delete set null,
  status text not null default 'novo_interesse' check (
    status in (
      'novo_interesse',
      'aguardando_contato',
      'contato_realizado',
      'visita_agendada',
      'em_negociacao',
      'lote_reservado',
      'compra_concluida',
      'nao_convertido'
    )
  ),
  notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 14. Lotes e empreendimentos favoritos
create table if not exists public.favorite_lots (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references public.journeys(id) on delete cascade,
  development_id uuid not null references public.developments(id) on delete cascade,
  lot_id uuid references public.lots(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 15. Projetos e documentos (Etapa 04)
create table if not exists public.client_projects (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null unique references public.journeys(id) on delete cascade,
  has_project boolean not null default false,
  requested_partner_ids uuid[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references public.journeys(id) on delete cascade,
  category text not null check (
    category in ('arquitetonico', 'estrutural', 'hidraulico', 'eletrico', 'interiores', 'outros')
  ),
  file_name text not null,
  file_size bigint not null default 0,
  mime_type text not null,
  file_url text not null,
  uploaded_at timestamptz not null default now()
);

-- 16. Fotos e vídeos do terreno (Etapa 07 — opcional)
create table if not exists public.land_media (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references public.journeys(id) on delete cascade,
  media_category text not null check (
    media_category in ('frontal', 'panoramica', 'laterais', 'acesso', 'rua_entorno', 'desniveis', 'obstaculos', 'video')
  ),
  file_name text not null,
  mime_type text not null,
  file_url text not null,
  uploaded_at timestamptz not null default now()
);

-- 17. Planejamento de entrada, prazo e início da obra (Etapas 05 e 06)
create table if not exists public.construction_plans (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null unique references public.journeys(id) on delete cascade,
  down_payment_method text check (
    down_payment_method in ('pix', 'transferencia', 'boleto', 'outra', 'nao_definido')
  ),
  down_payment_amount numeric(14, 2) check (down_payment_amount is null or down_payment_amount >= 50000),
  desired_start_date date,
  construction_duration text check (
    construction_duration in ('6_meses', '12_meses', '18_meses', '24_meses')
  ),
  is_estimated_date boolean not null default false,
  accepts_anticipation boolean not null default false,
  has_flexibility boolean not null default false,
  timeline_notes text default '',
  updated_at timestamptz not null default now()
);

-- 18. Agendamentos (Etapa 08)
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references public.journeys(id) on delete cascade,
  appointment_type text not null check (
    appointment_type in ('reuniao_online', 'visita_tecnica', 'visita_empreendimento')
  ),
  desired_date date not null,
  desired_time text not null,
  notes text default '',
  status text not null default 'aguardando_confirmacao' check (
    status in ('aguardando_confirmacao', 'confirmado', 'realizado', 'cancelado')
  ),
  created_at timestamptz not null default now()
);

-- 19. Avaliação técnica, Propostas comerciais e Contratação (Etapas 11, 12 e 13)
create table if not exists public.technical_evaluations (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null unique references public.journeys(id) on delete cascade,
  property_eval_status text not null default 'aguardando_terreno',
  construction_eval_status text not null default 'aguardando_projetos',
  property_notes text default '',
  construction_notes text default '',
  evaluated_by text default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references public.journeys(id) on delete cascade,
  version int not null default 1,
  status text not null default 'em_elaboracao' check (
    status in ('em_elaboracao', 'disponivel', 'enviada', 'aguardando_retorno', 'em_negociacao')
  ),
  amount numeric(14, 2),
  responsible text not null,
  notes text default '',
  pdf_url text,
  pdf_file_name text,
  proposal_date date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.contracts (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null unique references public.journeys(id) on delete cascade,
  status text not null default 'aguardando_aprovacao' check (
    status in (
      'aguardando_aprovacao',
      'em_negociacao',
      'contrato_em_elaboracao',
      'contrato_enviado',
      'aguardando_assinatura',
      'contratado',
      'nao_contratado'
    )
  ),
  signed_at timestamptz,
  notes text default '',
  updated_at timestamptz not null default now()
);

-- 20. Histórico de atividades e auditoria
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid references public.journeys(id) on delete cascade,
  actor_type text not null check (actor_type in ('cliente', 'admin', 'sistema')),
  actor_name text not null,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- ÍNDICES PARA CONSULTAS RÁPIDAS NO NEON
-- ============================================================================
create index if not exists idx_journeys_client_id on public.journeys(client_id);
create index if not exists idx_journeys_protocol on public.journeys(protocol);
create index if not exists idx_developments_region_id on public.developments(region_id);
create index if not exists idx_developments_city on public.developments(city);
create index if not exists idx_developments_status on public.developments(commercial_status);
create index if not exists idx_developments_standard on public.developments(land_standard);
create index if not exists idx_lots_development_id on public.lots(development_id);
create index if not exists idx_purchase_interests_dev_id on public.purchase_interests(development_id);
create index if not exists idx_purchase_interests_status on public.purchase_interests(status);
create index if not exists idx_activity_logs_journey_id on public.activity_logs(journey_id);

-- ============================================================================
-- TRIGGERS DE UPDATED_AT
-- ============================================================================
drop trigger if exists trg_clients_updated_at on public.clients;
create trigger trg_clients_updated_at before update on public.clients
  for each row execute function public.set_updated_at();

drop trigger if exists trg_journeys_updated_at on public.journeys;
create trigger trg_journeys_updated_at before update on public.journeys
  for each row execute function public.set_updated_at();

drop trigger if exists trg_developments_updated_at on public.developments;
create trigger trg_developments_updated_at before update on public.developments
  for each row execute function public.set_updated_at();

drop trigger if exists trg_purchase_interests_updated_at on public.purchase_interests;
create trigger trg_purchase_interests_updated_at before update on public.purchase_interests
  for each row execute function public.set_updated_at();
