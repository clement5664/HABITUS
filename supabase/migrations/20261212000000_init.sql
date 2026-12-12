-- ============================================================================
-- HABITUS — schéma initial
-- Principes :
--   * Toutes les données personnelles sont protégées par RLS (auth.uid()).
--   * Les XP ne sont JAMAIS écrits directement par le client : seules des fonctions
--     SQL `security definer` créditent / contre-passent des transactions, de façon
--     idempotente (contraintes d'unicité + solde net par source).
--   * Les dates « métier » (occurrence_date, completion_date) sont des dates locales
--     de l'utilisateur, transmises par l'application.
-- ============================================================================

-- gen_random_uuid() est natif depuis PostgreSQL 13 : aucune extension requise.

-- ---------------------------------------------------------------------------
-- Profils
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text check (char_length(first_name) <= 40),
  avatar_url text check (char_length(avatar_url) <= 512),
  intentions text[] not null default '{}',
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Profil créé automatiquement à l'inscription
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  insert into public.notifications_preferences (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Habitudes
-- ---------------------------------------------------------------------------
create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 60),
  description text check (char_length(description) <= 140),
  category text not null check (category in ('prayer','bible','sacraments','charity','spirituality','discipline','community')),
  icon text not null check (char_length(icon) <= 32),
  frequency jsonb not null default '{"kind":"daily"}'::jsonb
    check (frequency ->> 'kind' in ('daily','weekdays','times_per_week','weekly','every_n_days')),
  scheduled_days smallint[] check (scheduled_days <@ array[0,1,2,3,4,5,6]::smallint[]),
  times_per_day smallint not null default 1 check (times_per_day between 1 and 10),
  reminder_time time,
  reminder_enabled boolean not null default false,
  xp_reward smallint not null default 10 check (xp_reward between 1 and 50),
  start_date date not null default current_date,
  goal text check (char_length(goal) <= 140),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  template_id text,
  archived_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index habits_user_idx on public.habits (user_id, sort_order);

create table public.habit_completions (
  id uuid primary key default gen_random_uuid(),
  habit_id uuid not null references public.habits (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  occurrence_date date not null,
  occurrence_index smallint not null default 0 check (occurrence_index between 0 and 9),
  completed_at timestamptz not null default now(),
  xp_awarded smallint not null default 0 check (xp_awarded >= 0),
  -- une validation par occurrence prévue
  constraint habit_completions_unique unique (habit_id, occurrence_date, occurrence_index)
);
create index habit_completions_user_date_idx on public.habit_completions (user_id, occurrence_date);

-- ---------------------------------------------------------------------------
-- Défis (catalogue public) et défis personnels
-- ---------------------------------------------------------------------------
create table public.challenges (
  id text primary key,
  title text not null,
  description text not null,
  category text not null check (category in ('prayer','bible','spiritual','liturgical')),
  duration_days smallint not null check (duration_days between 1 and 366),
  difficulty text not null check (difficulty in ('easy','medium','hard')),
  xp_reward smallint not null check (xp_reward between 1 and 50), -- XP par étape
  xp_bonus smallint not null default 0 check (xp_bonus between 0 and 500),
  image_url text,
  liturgical_window text,
  is_published boolean not null default true
);

create table public.user_challenges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  challenge_id text references public.challenges (id),
  custom_title text not null check (char_length(custom_title) between 1 and 80),
  description text check (char_length(description) <= 600),
  category text not null default 'spiritual',
  image_key text,
  icon text,
  target_steps smallint check (target_steps between 1 and 366), -- null = sans durée fixe
  schedule jsonb not null default '{"kind":"daily"}'::jsonb,
  daily_goal text check (char_length(daily_goal) <= 140),
  linked_habit_id uuid references public.habits (id) on delete set null,
  reminder_time time,
  xp_per_step smallint not null check (xp_per_step between 1 and 50),
  xp_bonus smallint not null default 0 check (xp_bonus between 0 and 500),
  start_date date not null,
  end_date date,
  status text not null default 'active' check (status in ('active','paused','completed','abandoned')),
  attempt smallint not null default 1 check (attempt >= 1),
  progress smallint not null default 0,
  steps jsonb,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index user_challenges_user_idx on public.user_challenges (user_id, status);

create table public.challenge_completions (
  id uuid primary key default gen_random_uuid(),
  user_challenge_id uuid not null references public.user_challenges (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  attempt smallint not null default 1,
  completion_date date not null,
  completed_at timestamptz not null default now(),
  xp_awarded smallint not null default 0 check (xp_awarded >= 0),
  -- une étape par jour et par tentative
  constraint challenge_completions_unique unique (user_challenge_id, attempt, completion_date)
);
create index challenge_completions_user_idx on public.challenge_completions (user_id, completion_date);

-- ---------------------------------------------------------------------------
-- Grand livre des XP (append-only, écrit uniquement par les fonctions ci-dessous)
-- ---------------------------------------------------------------------------
create table public.xp_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  amount integer not null check (amount <> 0 and amount between -1000 and 1000),
  source_type text not null check (source_type in ('habit_completion','habit_reversal','challenge_step','challenge_step_reversal','challenge_bonus')),
  source_id uuid,
  source_key text not null,
  occurrence_date date not null,
  created_at timestamptz not null default now()
);
create index xp_transactions_user_key_idx on public.xp_transactions (user_id, source_key);
create index xp_transactions_user_date_idx on public.xp_transactions (user_id, occurrence_date);
-- Le bonus de fin de défi ne peut exister qu'une fois par tentative.
create unique index xp_transactions_bonus_once on public.xp_transactions (user_id, source_key) where source_type = 'challenge_bonus';

-- ---------------------------------------------------------------------------
-- Badges, préférences de notification, carnet
-- ---------------------------------------------------------------------------
create table public.badges (
  id text primary key,
  name text not null,
  description text not null,
  icon text not null,
  criteria jsonb not null
);

create table public.user_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  badge_id text not null references public.badges (id),
  unlocked_at timestamptz not null default now(),
  constraint user_badges_unique unique (user_id, badge_id)
);

create table public.notifications_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  content text not null check (char_length(content) between 1 and 4000),
  entry_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint journal_entries_unique unique (user_id, entry_date)
);

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- updated_at automatique
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger habits_touch before update on public.habits for each row execute function public.touch_updated_at();
create trigger user_challenges_touch before update on public.user_challenges for each row execute function public.touch_updated_at();
create trigger journal_touch before update on public.journal_entries for each row execute function public.touch_updated_at();

-- ============================================================================
-- Row Level Security
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.habits enable row level security;
alter table public.habit_completions enable row level security;
alter table public.challenges enable row level security;
alter table public.user_challenges enable row level security;
alter table public.challenge_completions enable row level security;
alter table public.xp_transactions enable row level security;
alter table public.badges enable row level security;
alter table public.user_badges enable row level security;
alter table public.notifications_preferences enable row level security;
alter table public.journal_entries enable row level security;

-- Profil : lecture / écriture de son propre profil uniquement
create policy "profiles_select_own" on public.profiles for select using (id = auth.uid());
create policy "profiles_insert_own" on public.profiles for insert with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- Habitudes : CRUD sur ses propres habitudes
create policy "habits_select_own" on public.habits for select using (user_id = auth.uid());
create policy "habits_insert_own" on public.habits for insert with check (user_id = auth.uid());
create policy "habits_update_own" on public.habits for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "habits_delete_own" on public.habits for delete using (user_id = auth.uid());

-- Validations, défis personnels, étapes, XP : lecture seule côté client (écriture via RPC)
create policy "completions_select_own" on public.habit_completions for select using (user_id = auth.uid());
create policy "user_challenges_select_own" on public.user_challenges for select using (user_id = auth.uid());
create policy "challenge_completions_select_own" on public.challenge_completions for select using (user_id = auth.uid());
create policy "xp_select_own" on public.xp_transactions for select using (user_id = auth.uid());
create policy "user_badges_select_own" on public.user_badges for select using (user_id = auth.uid());

-- Catalogue public (défis publiés, badges)
create policy "challenges_read_published" on public.challenges for select using (is_published);
create policy "badges_read_all" on public.badges for select using (true);

-- Préférences de notification et carnet
create policy "notif_select_own" on public.notifications_preferences for select using (user_id = auth.uid());
create policy "notif_insert_own" on public.notifications_preferences for insert with check (user_id = auth.uid());
create policy "notif_update_own" on public.notifications_preferences for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "journal_select_own" on public.journal_entries for select using (user_id = auth.uid());
create policy "journal_insert_own" on public.journal_entries for insert with check (user_id = auth.uid());
create policy "journal_update_own" on public.journal_entries for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "journal_delete_own" on public.journal_entries for delete using (user_id = auth.uid());

-- Défense en profondeur : aucune écriture directe sur les tables sensibles
revoke insert, update, delete on public.habit_completions, public.challenge_completions, public.xp_transactions, public.user_badges, public.user_challenges from anon, authenticated;
revoke all on public.challenges, public.badges from anon, authenticated;
grant select on public.challenges, public.badges to anon, authenticated;

-- ============================================================================
-- Fonctions sécurisées (attribution des XP)
-- ============================================================================
create or replace function public._require_user() returns uuid language plpgsql stable as $$
declare v uuid := auth.uid();
begin
  if v is null then raise exception 'not_authenticated' using errcode = '28000'; end if;
  return v;
end $$;

-- Garde-fou temporel : jamais de date future (tolérance d'un jour pour les fuseaux).
create or replace function public._assert_date(p_date date) returns void language plpgsql stable as $$
begin
  if p_date > (now() at time zone 'utc')::date + 1 then raise exception 'future_date'; end if;
end $$;

create or replace function public._net_xp(p_user uuid, p_key text) returns integer language sql stable as $$
  select coalesce(sum(amount), 0)::integer from public.xp_transactions where user_id = p_user and source_key = p_key;
$$;

-- Valider une occurrence d'habitude. Idempotent : rejouer l'appel ne crédite rien de plus.
create or replace function public.complete_habit(p_completion_id uuid, p_habit_id uuid, p_date date, p_index integer)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := public._require_user();
  v_habit public.habits%rowtype;
  v_id uuid;
  v_key text := format('habit:%s:%s:%s', p_habit_id, p_date, p_index);
  v_xp integer;
begin
  perform public._assert_date(p_date);
  select * into v_habit from public.habits where id = p_habit_id and user_id = v_user;
  if not found then raise exception 'unknown_habit'; end if;
  if p_date < v_habit.start_date then raise exception 'not_scheduled'; end if;
  if p_index < 0 or p_index >= greatest(v_habit.times_per_day, 1) then raise exception 'not_scheduled'; end if;

  -- Verrou par utilisateur : sérialise les validations concurrentes
  perform pg_advisory_xact_lock(hashtext(v_user::text));

  v_xp := case when public._net_xp(v_user, v_key) > 0 then 0 else v_habit.xp_reward end;
  insert into public.habit_completions (id, habit_id, user_id, occurrence_date, occurrence_index, xp_awarded)
  values (coalesce(p_completion_id, gen_random_uuid()), p_habit_id, v_user, p_date, p_index, v_xp)
  on conflict (habit_id, occurrence_date, occurrence_index) do nothing
  returning id into v_id;
  if v_id is null then return 0; end if;
  if v_xp > 0 then
    insert into public.xp_transactions (user_id, amount, source_type, source_id, source_key, occurrence_date)
    values (v_user, v_xp, 'habit_completion', v_id, v_key, p_date);
  end if;
  return v_xp;
end $$;

-- Annuler une validation : contre-passe exactement les XP accordés.
create or replace function public.uncomplete_habit(p_habit_id uuid, p_date date, p_index integer)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := public._require_user();
  v_row public.habit_completions%rowtype;
  v_key text := format('habit:%s:%s:%s', p_habit_id, p_date, p_index);
  v_rev integer;
begin
  perform pg_advisory_xact_lock(hashtext(v_user::text));
  delete from public.habit_completions
   where habit_id = p_habit_id and user_id = v_user and occurrence_date = p_date and occurrence_index = p_index
  returning * into v_row;
  if not found then return 0; end if;
  v_rev := least(v_row.xp_awarded, greatest(public._net_xp(v_user, v_key), 0));
  if v_rev > 0 then
    insert into public.xp_transactions (user_id, amount, source_type, source_id, source_key, occurrence_date)
    values (v_user, -v_rev, 'habit_reversal', v_row.id, v_key, p_date);
  end if;
  return -v_rev;
end $$;

-- Créer / modifier un défi personnel. Les récompenses des défis du catalogue
-- sont imposées par le serveur ; le statut « terminé » ne peut pas être forcé.
create or replace function public.upsert_user_challenge(p_row jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := public._require_user();
  v_id uuid := coalesce((p_row ->> 'id')::uuid, gen_random_uuid());
  v_existing public.user_challenges%rowtype;
  v_tpl public.challenges%rowtype;
  v_xp_step integer := least(greatest(coalesce((p_row ->> 'xp_per_step')::integer, 10), 1), 50);
  v_bonus integer := least(greatest(coalesce((p_row ->> 'xp_bonus')::integer, 0), 0), 300);
  v_status text := coalesce(p_row ->> 'status', 'active');
  v_attempt integer := greatest(coalesce((p_row ->> 'attempt')::integer, 1), 1);
  v_linked uuid := nullif(p_row ->> 'linked_habit_id', '')::uuid;
  v_exists boolean;
begin
  select * into v_existing from public.user_challenges where id = v_id;
  v_exists := found;
  if v_exists and v_existing.user_id <> v_user then raise exception 'forbidden'; end if;
  if (p_row ->> 'challenge_id') is not null then
    select * into v_tpl from public.challenges where id = p_row ->> 'challenge_id' and is_published;
    if found then v_xp_step := v_tpl.xp_reward; v_bonus := v_tpl.xp_bonus; end if;
  end if;
  if v_linked is not null and not exists (select 1 from public.habits where id = v_linked and user_id = v_user) then v_linked := null; end if;
  if v_status not in ('active','paused','abandoned','completed') then v_status := 'active'; end if;
  -- « completed » est réservé à validate_challenge_step (sauf s'il l'était déjà pour cette tentative)
  if v_exists and v_attempt < v_existing.attempt then v_attempt := v_existing.attempt; end if;
  if v_status = 'completed' and not (v_exists and v_existing.status = 'completed' and v_existing.attempt = v_attempt) then v_status := 'active'; end if;

  insert into public.user_challenges (id, user_id, challenge_id, custom_title, description, category, image_key, icon, target_steps, schedule,
    daily_goal, linked_habit_id, reminder_time, xp_per_step, xp_bonus, start_date, status, attempt, steps, completed_at)
  values (v_id, v_user, p_row ->> 'challenge_id', p_row ->> 'custom_title', p_row ->> 'description', coalesce(p_row ->> 'category', 'spiritual'),
    p_row ->> 'image_key', p_row ->> 'icon', nullif(p_row ->> 'target_steps', '')::smallint, coalesce(p_row -> 'schedule', '{"kind":"daily"}'::jsonb),
    p_row ->> 'daily_goal', v_linked, nullif(p_row ->> 'reminder_time', '')::time, v_xp_step, v_bonus,
    coalesce((p_row ->> 'start_date')::date, current_date), v_status, v_attempt, p_row -> 'steps',
    case when v_status = 'completed' then v_existing.completed_at end)
  on conflict (id) do update set
    custom_title = excluded.custom_title, description = excluded.description, image_key = excluded.image_key, icon = excluded.icon,
    target_steps = excluded.target_steps, schedule = excluded.schedule, daily_goal = excluded.daily_goal, linked_habit_id = excluded.linked_habit_id,
    reminder_time = excluded.reminder_time, xp_per_step = excluded.xp_per_step, xp_bonus = excluded.xp_bonus, status = excluded.status,
    attempt = excluded.attempt, start_date = excluded.start_date, steps = excluded.steps,
    completed_at = case when excluded.status = 'completed' then user_challenges.completed_at else null end
  where user_challenges.user_id = v_user;
  return v_id;
end $$;

-- Valider l'étape du jour d'un défi ; bonus de fin versé une seule fois.
create or replace function public.validate_challenge_step(p_completion_id uuid, p_user_challenge_id uuid, p_date date)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := public._require_user();
  v_uc public.user_challenges%rowtype;
  v_id uuid;
  v_key text;
  v_xp integer;
  v_count integer;
  v_total integer := 0;
begin
  perform public._assert_date(p_date);
  perform pg_advisory_xact_lock(hashtext(v_user::text));
  select * into v_uc from public.user_challenges where id = p_user_challenge_id and user_id = v_user for update;
  if not found then raise exception 'unknown_challenge'; end if;
  if v_uc.status <> 'active' then raise exception 'challenge_locked'; end if;
  if p_date < v_uc.start_date then raise exception 'not_started'; end if;
  select count(*) into v_count from public.challenge_completions where user_challenge_id = v_uc.id and attempt = v_uc.attempt;
  if v_uc.target_steps is not null and v_count >= v_uc.target_steps then raise exception 'challenge_locked'; end if;

  v_key := format('challenge:%s:%s:%s', v_uc.id, v_uc.attempt, p_date);
  v_xp := case when public._net_xp(v_user, v_key) > 0 then 0 else v_uc.xp_per_step end;
  insert into public.challenge_completions (id, user_challenge_id, user_id, attempt, completion_date, xp_awarded)
  values (coalesce(p_completion_id, gen_random_uuid()), v_uc.id, v_user, v_uc.attempt, p_date, v_xp)
  on conflict (user_challenge_id, attempt, completion_date) do nothing
  returning id into v_id;
  if v_id is null then return 0; end if;
  if v_xp > 0 then
    insert into public.xp_transactions (user_id, amount, source_type, source_id, source_key, occurrence_date)
    values (v_user, v_xp, 'challenge_step', v_id, v_key, p_date);
    v_total := v_xp;
  end if;
  v_count := v_count + 1;
  update public.user_challenges set progress = v_count where id = v_uc.id;
  if v_uc.target_steps is not null and v_count >= v_uc.target_steps then
    update public.user_challenges set status = 'completed', completed_at = now(), end_date = p_date where id = v_uc.id;
    if v_uc.xp_bonus > 0 then
      insert into public.xp_transactions (user_id, amount, source_type, source_id, source_key, occurrence_date)
      values (v_user, v_uc.xp_bonus, 'challenge_bonus', v_uc.id, format('challenge-bonus:%s:%s', v_uc.id, v_uc.attempt), p_date)
      on conflict do nothing;
      if found then v_total := v_total + v_uc.xp_bonus; end if;
    end if;
  end if;
  return v_total;
end $$;

create or replace function public.undo_challenge_step(p_user_challenge_id uuid, p_date date)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := public._require_user();
  v_uc public.user_challenges%rowtype;
  v_row public.challenge_completions%rowtype;
  v_key text;
  v_rev integer;
begin
  perform pg_advisory_xact_lock(hashtext(v_user::text));
  select * into v_uc from public.user_challenges where id = p_user_challenge_id and user_id = v_user;
  if not found then raise exception 'unknown_challenge'; end if;
  if v_uc.status = 'completed' then raise exception 'challenge_locked'; end if;
  delete from public.challenge_completions where user_challenge_id = v_uc.id and attempt = v_uc.attempt and completion_date = p_date
  returning * into v_row;
  if not found then return 0; end if;
  v_key := format('challenge:%s:%s:%s', v_uc.id, v_uc.attempt, p_date);
  v_rev := least(v_row.xp_awarded, greatest(public._net_xp(v_user, v_key), 0));
  if v_rev > 0 then
    insert into public.xp_transactions (user_id, amount, source_type, source_id, source_key, occurrence_date)
    values (v_user, -v_rev, 'challenge_step_reversal', v_row.id, v_key, p_date);
  end if;
  update public.user_challenges set progress = greatest(progress - 1, 0) where id = v_uc.id;
  return -v_rev;
end $$;

-- RGPD : suppression définitive du compte et de toutes les données (cascade).
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public, auth as $$
declare v_user uuid := public._require_user();
begin
  delete from auth.users where id = v_user;
end $$;

-- Total d'XP (pratique pour un tableau de bord serveur)
create or replace view public.user_xp_totals with (security_invoker = true) as
  select user_id, greatest(sum(amount), 0)::integer as total_xp from public.xp_transactions group by user_id;

revoke all on function public.complete_habit(uuid, uuid, date, integer) from public, anon;
revoke all on function public.uncomplete_habit(uuid, date, integer) from public, anon;
revoke all on function public.upsert_user_challenge(jsonb) from public, anon;
revoke all on function public.validate_challenge_step(uuid, uuid, date) from public, anon;
revoke all on function public.undo_challenge_step(uuid, date) from public, anon;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.complete_habit(uuid, uuid, date, integer) to authenticated;
grant execute on function public.uncomplete_habit(uuid, date, integer) to authenticated;
grant execute on function public.upsert_user_challenge(jsonb) to authenticated;
grant execute on function public.validate_challenge_step(uuid, uuid, date) to authenticated;
grant execute on function public.undo_challenge_step(uuid, date) to authenticated;
grant execute on function public.delete_my_account() to authenticated;
