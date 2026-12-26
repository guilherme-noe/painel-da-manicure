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

-- Daily Web Push reminders (aba Eu). Account-only: the server needs to know
-- where to send; guest mode keeps the setting on the device only.
create table if not exists public.reminder_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  enabled boolean not null default false,
  reminder_time time not null default '19:00',
  timezone text not null default 'America/Manaus',
  updated_at timestamptz not null default now()
);

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  last_sent_on date,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.reminder_settings enable row level security;
alter table public.push_subscriptions enable row level security;

drop policy if exists "own reminder settings" on public.reminder_settings;
create policy "own reminder settings" on public.reminder_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own push subscriptions" on public.push_subscriptions;
create policy "own push subscriptions" on public.push_subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Cron secret, stored only as a SHA-256 hash. Set it once after applying:
--   insert into public.cron_secret (id, secret_hash)
--   values (1, encode(sha256(convert_to('SEU_CRON_SECRET', 'UTF8')), 'hex'))
--   on conflict (id) do update set secret_hash = excluded.secret_hash;
create table if not exists public.cron_secret (
  id integer primary key check (id = 1),
  secret_hash text not null
);
alter table public.cron_secret enable row level security;
-- No policies: nobody reads it through the API; only the RPCs below check it.

create or replace function public.check_cron_secret(p_secret text)
returns boolean language sql security definer set search_path = public as $$
  select exists (
    select 1 from public.cron_secret
    where id = 1
      and secret_hash = encode(sha256(convert_to(coalesce(p_secret, ''), 'UTF8')), 'hex')
  );
$$;
revoke all on function public.check_cron_secret(text) from public, anon, authenticated;

create or replace function public.due_reminders(p_secret text)
returns table (subscription_id uuid, endpoint text, p256dh text, auth text, local_date date)
language plpgsql security definer set search_path = public as $$
begin
  if not public.check_cron_secret(p_secret) then
    raise exception 'unauthorized';
  end if;
  return query
  select s.id, s.endpoint, s.p256dh, s.auth,
         (now() at time zone r.timezone)::date
  from public.reminder_settings r
  join public.push_subscriptions s on s.user_id = r.user_id
  where r.enabled
    and (now() at time zone r.timezone)::time >= r.reminder_time
    and (now() at time zone r.timezone)::time < r.reminder_time + interval '2 hours'
    and s.last_sent_on is distinct from (now() at time zone r.timezone)::date;
end;
$$;

create or replace function public.mark_reminder_sent(p_secret text, p_subscription_id uuid, p_local_date date)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.check_cron_secret(p_secret) then raise exception 'unauthorized'; end if;
  update public.push_subscriptions set last_sent_on = p_local_date where id = p_subscription_id;
end;
$$;

create or replace function public.delete_push_subscription(p_secret text, p_endpoint text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.check_cron_secret(p_secret) then raise exception 'unauthorized'; end if;
  delete from public.push_subscriptions where endpoint = p_endpoint;
end;
$$;

revoke all on function public.due_reminders(text) from public;
revoke all on function public.mark_reminder_sent(text, uuid, date) from public;
revoke all on function public.delete_push_subscription(text, text) from public;
grant execute on function public.due_reminders(text) to anon;
grant execute on function public.mark_reminder_sent(text, uuid, date) to anon;
grant execute on function public.delete_push_subscription(text, text) to anon;
