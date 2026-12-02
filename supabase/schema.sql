-- =============================================================================
-- Mushroom Bot SaaS — Multi-Tenant Database Schema (Supabase Postgres + RLS)
-- =============================================================================

create extension if not exists "pgcrypto";

-- 1. Workspaces (Tenants / Brands)
create table if not exists workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null,
  name text not null,
  slug text unique not null,
  plan text not null default 'sprout' check (plan in ('sprout', 'pro', 'scale')),
  stripe_customer_id text,
  stripe_subscription_id text,
  monthly_publish_quota integer not null default 30,
  monthly_publish_used integer not null default 0,
  brand_ink_light text not null default '#2C241E',
  brand_ink_dark text not null default '#EDE5D5',
  created_at timestamptz not null default now()
);

-- 2. Connected Channels (Printify & Shopify per Workspace)
create table if not exists store_connections (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  provider text not null check (provider in ('printify', 'shopify')),
  shop_name text not null,
  shop_domain_or_id text not null,
  access_token_encrypted text not null,
  default_theme_template text default '',
  default_delivery_profile_id text default '',
  auto_swatch_metaobjects boolean not null default true,
  status text not null default 'connected',
  updated_at timestamptz not null default now(),
  unique (workspace_id, provider)
);

-- 3. Design Assets (/designs) — Dual-track Light & Dark Garment PNGs
create table if not exists designs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  title text not null,
  sku_code text not null,
  pillar text default 'CORE',
  garment_track text not null default 'dual' check (garment_track in ('light', 'dark', 'dual')),
  light_png_url text,
  dark_png_url text,
  original_url text not null,
  width integer default 1080,
  height integer default 1080,
  ai_headline text,
  ai_description text,
  ai_tags text[] default '{}',
  status text not null default 'ready' check (status in ('draft', 'ready', 'published')),
  created_at timestamptz not null default now()
);

-- 4. Brand Mockup Templates (Light/Dark Garment Auto-Matching + Placement)
create table if not exists mockup_templates (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name text not null,
  garment_color text not null,
  garment_hex text not null default '#EDE8DE',
  is_dark_garment boolean not null default false,
  image_url text not null,
  blend_mode text not null default 'multiply' check (blend_mode in ('multiply', 'screen', 'normal')),
  blend_opacity real not null default 0.90,
  scale real not null default 0.48,
  x_offset real not null default 0.0,
  y_ratio real not null default 0.25,
  created_at timestamptz not null default now()
);

-- 5. Printify Product Blueprints (Templates)
create table if not exists product_templates (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name text not null,
  printify_blueprint_id integer not null,
  printify_provider_id integer not null,
  base_price_cents integer not null default 3499,
  compare_at_price_cents integer default 4499,
  enabled_colors jsonb not null default '[]'::jsonb,
  enabled_sizes text[] not null default '{"S","M","L","XL","2XL"}',
  print_area_scale real not null default 0.85,
  print_area_x real not null default 0.5,
  print_area_y real not null default 0.42,
  shopify_template_suffix text default '',
  shopify_tags text[] default '{}',
  created_at timestamptz not null default now()
);

-- 6. Bulk Publish Jobs Queue
create table if not exists publish_jobs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  product_template_id uuid references product_templates(id) on delete set null,
  status text not null default 'queued' check (status in ('queued', 'compositing', 'printify_sync', 'shopify_sync', 'completed', 'failed')),
  total_items integer not null default 0,
  completed_items integer not null default 0,
  failed_items integer not null default 0,
  logs jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);

-- Row-Level Security (Strict Multi-Tenant Isolation)
alter table workspaces enable row level security;
alter table store_connections enable row level security;
alter table designs enable row level security;
alter table mockup_templates enable row level security;
alter table product_templates enable row level security;
alter table publish_jobs enable row level security;

create policy "Workspace owners full access" on workspaces
  for all using (auth.uid() = owner_id);

create policy "Tenant isolation store_connections" on store_connections
  for all using (workspace_id in (select id from workspaces where owner_id = auth.uid()));

create policy "Tenant isolation designs" on designs
  for all using (workspace_id in (select id from workspaces where owner_id = auth.uid()));

create policy "Tenant isolation mockup_templates" on mockup_templates
  for all using (workspace_id in (select id from workspaces where owner_id = auth.uid()));

create policy "Tenant isolation product_templates" on product_templates
  for all using (workspace_id in (select id from workspaces where owner_id = auth.uid()));

create policy "Tenant isolation publish_jobs" on publish_jobs
  for all using (workspace_id in (select id from workspaces where owner_id = auth.uid()));
