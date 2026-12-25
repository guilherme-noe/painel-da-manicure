-- Painel da Manicure — Supabase schema. Run once in the SQL editor.
-- Each account only ever sees its own rows (row-level security).

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  created_at timestamptz not null default now()
);

create table if not exists public.attendances (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  client_name text not null check (char_length(trim(client_name)) between 1 and 80),
  service text not null check (char_length(trim(service)) between 1 and 80),
  date date not null,
  price_cents integer not null check (price_cents > 0 and price_cents <= 10000000),
  created_at timestamptz not null default now()
);

create table if not exists public.expenses (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  description text not null check (char_length(trim(description)) between 1 and 80),
  date date not null,
  price_cents integer not null check (price_cents > 0 and price_cents <= 10000000),
  created_at timestamptz not null default now()
);

create index if not exists attendances_user_date_idx on public.attendances (user_id, date desc);
create index if not exists expenses_user_date_idx on public.expenses (user_id, date desc);

alter table public.profiles enable row level security;
alter table public.attendances enable row level security;
alter table public.expenses enable row level security;

drop policy if exists "own profile" on public.profiles;
create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "own attendances" on public.attendances;
create policy "own attendances" on public.attendances
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own expenses" on public.expenses;
create policy "own expenses" on public.expenses
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Lets a signed-in user delete their own auth account from the app.
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
