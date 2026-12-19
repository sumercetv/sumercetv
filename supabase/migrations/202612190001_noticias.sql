-- Noticias y blog de SUMERCÉ TV (pedido del propietario, 19 dic 2026).
-- Cada artículo se crea y edita desde /admin (Noticias y blog). Lectura pública solo de
-- artículos publicados con fecha de publicación cumplida; escritura solo para administradores.
begin;
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 90),
  title text not null check (char_length(title) between 1 and 160),
  excerpt text not null default '' check (char_length(excerpt) <= 300),
  body text not null default '' check (char_length(body) <= 20000),
  image_url text,
  image_alt text not null default '' check (char_length(image_alt) <= 200),
  category text not null default 'Noticias' check (category in ('Noticias','Comunidad','Eventos','Marcas','Programación')),
  author text not null default '' check (char_length(author) <= 80),
  published_at timestamptz not null default now(),
  featured boolean not null default false,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index posts_public_date on public.posts(published, published_at desc);
create trigger touch_updated before update on public.posts for each row execute function private.touch_updated();
alter table public.posts enable row level security;
grant select, insert, update, delete on public.posts to authenticated;
create policy admin_all on public.posts for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
grant select on public.posts to anon;
create policy published_read on public.posts for select to anon, authenticated using (published and published_at <= now());
grant all on public.posts to service_role;
commit;
