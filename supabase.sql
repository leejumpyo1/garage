-- GARAGE · 우리 차 관리 — Supabase 스키마 (차고 = 고객 1팀, 데이터는 차고별로 완전히 분리)

create table if not exists public.garages (
  id uuid primary key default gen_random_uuid(),
  name text not null default '우리 차고',
  invite_code text unique not null default upper(substr(md5(random()::text), 1, 6)),
  plan text not null default 'free',
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists public.garage_members (
  garage_id uuid not null references public.garages(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (garage_id, user_id)
);
create index if not exists garage_members_user_idx on public.garage_members(user_id);

create table if not exists public.records (
  garage_id uuid not null references public.garages(id) on delete cascade,
  id text not null,
  type text not null check (type in ('log','cfg','car','driver')),
  car text not null default '',
  date text not null default '',
  by text not null default '',
  data jsonb not null default '{}'::jsonb,
  created_at bigint not null default 0,
  updated_at bigint not null default 0,
  primary key (garage_id, id)
);

alter table public.garages enable row level security;
alter table public.garage_members enable row level security;
alter table public.records enable row level security;

create or replace function public.is_member(g uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.garage_members m where m.garage_id = g and m.user_id = (select auth.uid()));
$$;

create policy "members read garage" on public.garages for select to authenticated using (public.is_member(id));
create policy "members rename garage" on public.garages for update to authenticated using (public.is_member(id)) with check (public.is_member(id));
create policy "members see crew" on public.garage_members for select to authenticated using (public.is_member(garage_id));
create policy "members read records" on public.records for select to authenticated using (public.is_member(garage_id));
create policy "members insert records" on public.records for insert to authenticated with check (public.is_member(garage_id));
create policy "members update records" on public.records for update to authenticated using (public.is_member(garage_id)) with check (public.is_member(garage_id));
create policy "members delete records" on public.records for delete to authenticated using (public.is_member(garage_id));

-- 차고 만들기 (만든 사람 = owner)
create or replace function public.create_garage(p_name text) returns public.garages
language plpgsql security definer set search_path = '' as $$
declare g public.garages;
begin
  if auth.uid() is null then raise exception 'auth'; end if;
  insert into public.garages(name, created_by) values (coalesce(nullif(trim(p_name), ''), '우리 차고'), auth.uid()) returning * into g;
  insert into public.garage_members(garage_id, user_id, role) values (g.id, auth.uid(), 'owner');
  return g;
end $$;

-- 초대 코드로 참여
create or replace function public.join_garage(p_code text) returns public.garages
language plpgsql security definer set search_path = '' as $$
declare g public.garages;
begin
  if auth.uid() is null then raise exception 'auth'; end if;
  select * into g from public.garages where invite_code = upper(trim(p_code));
  if g.id is null then return null; end if;
  insert into public.garage_members(garage_id, user_id) values (g.id, auth.uid()) on conflict do nothing;
  return g;
end $$;

-- 내 차고 목록
create or replace function public.my_garages() returns table(id uuid, name text, role text, members bigint)
language sql stable security definer set search_path = '' as $$
  select g.id, g.name, m.role, (select count(*) from public.garage_members x where x.garage_id = g.id)
  from public.garages g join public.garage_members m on m.garage_id = g.id
  where m.user_id = (select auth.uid()) order by m.joined_at;
$$;

revoke execute on function public.create_garage(text), public.join_garage(text), public.my_garages(), public.is_member(uuid) from public, anon;
grant execute on function public.create_garage(text), public.join_garage(text), public.my_garages(), public.is_member(uuid) to authenticated;
