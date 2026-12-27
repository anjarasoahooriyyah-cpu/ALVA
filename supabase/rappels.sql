-- ALVA : envoi des rappels quand l'application est fermée.
-- À coller dans Supabase > SQL Editor, puis « Run ». Peut être relancé sans risque.

-- Clés d'envoi : créées par la fonction, illisibles depuis l'application.
create table if not exists public.alva_push_keys (
  id int primary key check (id = 1),
  public_key text not null,
  private_key text not null
);
alter table public.alva_push_keys enable row level security;
revoke all on public.alva_push_keys from anon, authenticated;

-- Appareils à prévenir
create table if not exists public.alva_push_subs (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  p256dh text not null,
  auth text not null
);

-- Rappels à venir
create table if not exists public.alva_push_queue (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint text not null references public.alva_push_subs(endpoint) on delete cascade,
  send_at timestamptz not null,
  tag text not null,
  body text not null,
  page text not null
);

alter table public.alva_push_subs enable row level security;
alter table public.alva_push_queue enable row level security;
drop policy if exists "Chacun ses appareils" on public.alva_push_subs;
drop policy if exists "Chacun ses rappels" on public.alva_push_queue;
create policy "Chacun ses appareils" on public.alva_push_subs for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Chacun ses rappels" on public.alva_push_queue for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.alva_push_subs, public.alva_push_queue to authenticated;
grant all on public.alva_push_keys, public.alva_push_subs, public.alva_push_queue to service_role;

-- Toutes les minutes, demander à la fonction « rappels » d'envoyer ce qui est à l'heure.
create extension if not exists pg_cron;
create extension if not exists pg_net;
select cron.schedule('alva-rappels', '* * * * *',
  $$ select net.http_post(url := 'https://epgzocaxbnzhwaijttgv.supabase.co/functions/v1/rappelss') $$);
