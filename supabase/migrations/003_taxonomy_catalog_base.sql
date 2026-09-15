-- Pure catalog reference data with no cross-table dependency beyond identity:
-- categories/subcategories (Category/Subcategory), video_sources (VideoSource,
-- src/types/video.ts), exam_categories (ExamCategory), achievements (Achievement).
-- All public-read, admin-write only (Pattern A).

create table categories (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  slug          text not null unique,
  icon          text not null,
  description   text,
  sort_order    int not null default 0,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create trigger categories_set_updated_at
  before update on categories for each row execute function set_updated_at();

create table subcategories (
  id            uuid primary key default gen_random_uuid(),
  category_id   uuid not null references categories(id) on delete cascade,
  name          text not null,
  slug          text not null,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (category_id, slug)
);

create index subcategories_category_id_idx on subcategories(category_id);

create trigger subcategories_set_updated_at
  before update on subcategories for each row execute function set_updated_at();

create table video_sources (
  id                  uuid primary key default gen_random_uuid(),
  provider            video_provider not null default 'mock_remote',
  -- Cloudflare Stream video UID in the future; a mock key today. Never a
  -- public URL — see src/types/video.ts.
  provider_ref        text not null,
  duration_seconds    int not null default 0,
  poster_url          text,
  captions_available  boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create trigger video_sources_set_updated_at
  before update on video_sources for each row execute function set_updated_at();

create table exam_categories (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  slug          text not null unique,
  description   text,
  icon          text,
  year          int,
  institution   text,
  sort_order    int not null default 0,
  status        exam_category_status not null default 'active',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create trigger exam_categories_set_updated_at
  before update on exam_categories for each row execute function set_updated_at();

create table achievements (
  id            uuid primary key default gen_random_uuid(),
  kind          achievement_kind not null,
  title         text not null,
  description   text not null,
  icon          text not null,
  created_at    timestamptz not null default now()
);

-- RLS: public read, admin write, for all four tables.
alter table categories enable row level security;
alter table subcategories enable row level security;
alter table video_sources enable row level security;
alter table exam_categories enable row level security;
alter table achievements enable row level security;

create policy categories_select on categories for select using (true);
create policy categories_write on categories for all
  using (is_admin()) with check (is_admin());

create policy subcategories_select on subcategories for select using (true);
create policy subcategories_write on subcategories for all
  using (is_admin()) with check (is_admin());

create policy video_sources_select on video_sources for select using (true);
create policy video_sources_write on video_sources for all
  using (is_admin()) with check (is_admin());

create policy exam_categories_select on exam_categories for select using (true);
create policy exam_categories_write on exam_categories for all
  using (is_admin()) with check (is_admin());

create policy achievements_select on achievements for select using (true);
create policy achievements_write on achievements for all
  using (is_admin()) with check (is_admin());
