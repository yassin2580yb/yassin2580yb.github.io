-- 13: two kinds of session
-- private  = created for a coach and specific players; only they see it, never in Free slots
-- public   = a free slot the academy publishes on purpose; bookable by anyone as before
alter table public.sessions add column if not exists visibility text not null default 'private';
alter table public.sessions drop constraint if exists sessions_visibility_chk;
alter table public.sessions add constraint sessions_visibility_chk check (visibility in ('private','public'));

create table if not exists public.session_invites (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions(id) on delete cascade,
  player_id uuid not null references public.profiles(id) on delete cascade,
  created_by uuid,
  created_at timestamptz not null default now(),
  unique (session_id, player_id)
);
create index if not exists session_invites_player_idx on public.session_invites(player_id);

alter table public.session_invites enable row level security;
drop policy if exists si_sel on public.session_invites;
create policy si_sel on public.session_invites for select using (player_id = auth.uid() or has_perm('bookings.manage'));
drop policy if exists si_wr on public.session_invites;
create policy si_wr on public.session_invites for all using (has_perm('bookings.manage')) with check (has_perm('bookings.manage'));
grant select, insert, update, delete on public.session_invites to authenticated;

-- sessions table: players only reach public ones, their own bookings and their invites.
-- The helper is security definer so the sessions policy never re-enters the bookings policy.
create or replace function public.sees_session(sid uuid)
returns boolean
language sql
stable
security definer
set search_path to 'public'
as $function$
  select exists (select 1 from public.bookings b where b.session_id = sid and b.player_id = auth.uid())
      or exists (select 1 from public.session_invites i where i.session_id = sid and i.player_id = auth.uid());
$function$;

drop policy if exists ses_sel on public.sessions;
create policy ses_sel on public.sessions for select using (
  is_active_member() and (
    my_role() in ('admin','operations')
    or coach_id = auth.uid()
    or visibility = 'public'
    or public.sees_session(id)
  )
);

-- v_sessions keeps the same shape, now with visibility and the same privacy rule
create or replace view public.v_sessions as
select v.*
from (
  select s.id, s.title, s.kind, s.level, s.starts_at, s.ends_at, s.coach_id, s.court_id,
         s.capacity, s.status, s.notes, s.summary, s.created_by, s.created_at,
         (select p.full_name from public.profiles p where p.id = s.coach_id) as coach_name,
         (select c.name from public.courts c where c.id = s.court_id) as court_name,
         coalesce((select count(*) from public.bookings b where b.session_id = s.id and b.status in ('requested','confirmed','attended')), 0)::int as booked,
         (select b.id from public.bookings b where b.session_id = s.id and b.player_id = auth.uid()) as my_booking_id,
         (select b.status from public.bookings b where b.session_id = s.id and b.player_id = auth.uid()) as my_booking_status,
         exists (select 1 from public.coach_blocks cb where cb.coach_id = s.coach_id and cb.block_date = ((s.starts_at at time zone 'Africa/Cairo'))::date) as coach_blocked,
         s.fill_closed,
         s.visibility
  from public.sessions s
  where public.is_active_member()
    and (
      public.my_role() in ('admin','operations')
      or s.coach_id = auth.uid()
      or s.visibility = 'public'
      or exists (select 1 from public.bookings b where b.session_id = s.id and b.player_id = auth.uid())
      or exists (select 1 from public.session_invites i where i.session_id = s.id and i.player_id = auth.uid())
    )
) v;

-- booking a private session needs an invite (staff add players through staff_book_player)
create or replace function public.book_session(p_session uuid)
returns uuid
language plpgsql
security definer
set search_path to 'public','private'
as $function$
declare s public.sessions; me uuid:=auth.uid(); acc record; booked int; st text; bid uuid; autoc boolean; dropin boolean; dprice numeric; myStatus text;
begin
  if me is null then raise exception 'Not signed in'; end if;
  select status into myStatus from public.profiles where id=me;
  if myStatus='frozen' then raise exception 'Your account is frozen. Ask the academy to bring you back.'; end if;
  if myStatus is distinct from 'active' then raise exception 'Your account is not approved yet'; end if;
  select * into s from public.sessions where id=p_session for update;
  if not found or s.status<>'scheduled' then raise exception 'This session is not available'; end if;
  if s.fill_closed then raise exception 'This session is not open for booking'; end if;
  if s.visibility='private' and not exists(select 1 from public.session_invites i where i.session_id=p_session and i.player_id=me) then
    raise exception 'This session is not open for booking';
  end if;
  if s.starts_at<=now() then raise exception 'This session already started'; end if;
  if exists(select 1 from public.bookings where session_id=p_session and player_id=me and status in ('requested','confirmed','attended')) then raise exception 'You already booked this session'; end if;
  if exists(select 1 from public.coach_blocks cb where cb.coach_id=s.coach_id and cb.block_date=((s.starts_at at time zone 'Africa/Cairo'))::date) then raise exception 'The coach is off that day. Pick another slot.'; end if;
  select count(*) into booked from public.bookings where session_id=p_session and status in ('requested','confirmed','attended');
  if booked>=s.capacity then raise exception 'This session is full'; end if;
  select * into acc from public.v_player_account where player_id=me;
  if acc.total_sessions-acc.used_sessions<=0 then
    select value='true' into dropin from public.settings where key='allow_drop_in';
    if coalesce(dropin,false) then
      select coalesce(nullif(value,'')::numeric,0) into dprice from public.settings where key='drop_in_price';
      insert into public.credits(player_id,label,sessions,price,created_by) values(me,'Single session',1,coalesce(dprice,0),me);
    else
      raise exception 'You have no sessions left. Ask the academy to add a package.';
    end if;
  end if;
  select value='true' into autoc from public.settings where key='auto_confirm';
  st := case when coalesce(autoc,false) then 'confirmed' else 'requested' end;
  insert into public.bookings(session_id,player_id,status) values(p_session,me,st)
    on conflict (session_id,player_id) do update set status=excluded.status, attendance_confirmed=false, updated_at=now()
    returning id into bid;
  return bid;
end $function$;

-- slot alerts never mention a private session
create or replace function private.notify_players(sid uuid, ttl text, starts timestamptz, lvl text, spots int)
returns void
language plpgsql
security definer
set search_path to 'public','private'
as $function$
declare r record; vis text;
begin
  select visibility into vis from public.sessions where id=sid;
  if vis is distinct from 'public' then return; end if;
  if exists (select 1 from public.sessions s where s.id=sid and s.fill_closed) then return; end if;
  for r in select p.id pid from public.profiles p
           where p.role='player' and p.status='active'
             and (lvl is null or lvl = '' or lvl ilike 'all%' or lower(coalesce(p.level,'')) = lower(lvl))
             and private.sessions_left(p.id) > 0
             and not exists (select 1 from public.bookings b where b.session_id = sid and b.player_id = p.id and b.status in ('confirmed','attended'))
           limit 60 loop
    perform private.notify(r.pid, 'A slot just opened 🎾',
      spots || ' spot' || case when spots = 1 then '' else 's' end || ' left for ' || ttl || ' on ' || private.fmt_when(starts) || '. Book it from the app before it goes.',
      'slot_alert', sid, '#/app/slots', 'slot:' || sid || ':' || r.pid);
  end loop;
end $function$;

-- staff invite players to a session
create or replace function public.invite_players(p_session uuid, p_players uuid[])
returns int
language plpgsql
security definer
set search_path to 'public','private'
as $function$
declare s public.sessions; r uuid; n int := 0;
begin
  if not public.has_perm('bookings.manage') then raise exception 'Not allowed'; end if;
  select * into s from public.sessions where id=p_session;
  if not found then raise exception 'Session not found'; end if;
  foreach r in array p_players loop
    insert into public.session_invites(session_id,player_id,created_by) values(p_session,r,auth.uid())
      on conflict (session_id,player_id) do nothing;
    if found then
      n := n + 1;
      perform private.notify(r, 'You are invited 🎾', s.title || ' on ' || private.fmt_when(s.starts_at) || '. Open the app to confirm your place.', 'session_invite', p_session, '#/app/sessions?invite=' || p_session, 'inv:' || p_session || ':' || r);
    end if;
  end loop;
  return n;
end $function$;

create or replace function public.uninvite_player(p_session uuid, p_player uuid)
returns void
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if not public.has_perm('bookings.manage') then raise exception 'Not allowed'; end if;
  delete from public.session_invites where session_id=p_session and player_id=p_player;
end $function$;
