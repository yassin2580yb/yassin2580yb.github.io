-- Vamos: group confirmation, unpaid removal, freeze requests, notification prefs
-- Applied 2026-12-06. Additive only: no existing rows are deleted.

-- ---------------------------------------------------------------- bookings
alter table public.bookings add column if not exists rsvp_ask_count integer not null default 0;
alter table public.bookings add column if not exists unpaid_removed_at timestamptz;
alter table public.bookings add column if not exists group_choice_at timestamptz;
alter table public.bookings drop constraint if exists bookings_status_check;
alter table public.bookings add constraint bookings_status_check check (status in ('requested','confirmed','rejected','cancelled','late_cancelled','attended','no_show','removed_unpaid'));

create index if not exists bookings_active_ses_idx on public.bookings(session_id) where status in ('requested','confirmed');

-- ---------------------------------------------------------------- freeze
alter table public.profiles add column if not exists frozen_at timestamptz;
alter table public.profiles drop constraint if exists profiles_status_check;
alter table public.profiles add constraint profiles_status_check check (status in ('pending','active','suspended','frozen'));

create table if not exists public.freeze_requests(
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'freeze',
  reason text,
  status text not null default 'requested',
  requested_at timestamptz not null default now(),
  decided_by uuid references public.profiles(id) on delete set null,
  decided_at timestamptz,
  note text,
  ended_at timestamptz,
  ended_by uuid references public.profiles(id) on delete set null
);
alter table public.freeze_requests drop constraint if exists freeze_requests_status_chk;
alter table public.freeze_requests add constraint freeze_requests_status_chk check (status in ('requested','approved','declined','cancelled','ended'));
alter table public.freeze_requests drop constraint if exists freeze_requests_kind_chk;
alter table public.freeze_requests add constraint freeze_requests_kind_chk check (kind in ('freeze','return'));
create index if not exists freeze_requests_player_idx on public.freeze_requests(player_id, requested_at desc);
create unique index if not exists freeze_requests_open_idx on public.freeze_requests(player_id) where status='requested';

alter table public.freeze_requests enable row level security;
drop policy if exists fr_sel on public.freeze_requests;
create policy fr_sel on public.freeze_requests for select to authenticated
  using (player_id = auth.uid() or public.has_perm('players.manage') or public.has_perm('staff.manage'));
grant select on public.freeze_requests to authenticated;

-- ---------------------------------------------------------------- notification preferences
create or replace function private.notify(uid uuid, t text, b text, ty text, rel uuid, link text, dk text DEFAULT NULL::text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','private'
AS $function$
declare pref_key text; allowed boolean;
begin
  if uid is null then return; end if;
  pref_key := case
    when ty in ('reminder_24h','reminder_1h','reminder_rsvp','group_choice','rsvp_reminder') then 'reminders'
    when ty in ('booking_confirmed','booking_requested','booking_rejected','booking_cancelled','booking_rescheduled','session_cancelled','coach_court') then 'bookings'
    when ty in ('package_low','package_expiry','credit_added') then 'packages'
    when ty in ('payment_reminder','payment_deadline','payment_confirmed','payment_pending','payment_rejected','unpaid_removed') then 'payments'
    when ty in ('slot_alert','slot_open') then 'slots'
    when ty in ('announcement','announcements') then 'announcements'
    else null end;
  if pref_key is not null then
    select coalesce((p.notify_prefs ->> pref_key)::boolean, true) into allowed from public.profiles p where p.id = uid;
    if allowed is false then return; end if;
  end if;
  insert into public.notifications(user_id, title, body, type, related_id, deep_link, dedupe_key)
  values(uid, t, b, ty, rel, link, dk) on conflict (dedupe_key) do nothing;
end $function$;

-- ---------------------------------------------------------------- booking gate for frozen accounts
create or replace function public.book_session(p_session uuid)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','private'
AS $function$
declare s public.sessions; me uuid:=auth.uid(); acc record; booked int; st text; bid uuid; autoc boolean; dropin boolean; dprice numeric; myStatus text;
begin
  if me is null then raise exception 'Not signed in'; end if;
  select status into myStatus from public.profiles where id=me;
  if myStatus='frozen' then raise exception 'Your account is frozen. Ask the academy to bring you back.'; end if;
  if myStatus is distinct from 'active' then raise exception 'Your account is not approved yet'; end if;
  select * into s from public.sessions where id=p_session for update;
  if not found or s.status<>'scheduled' then raise exception 'This session is not available'; end if;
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

-- ---------------------------------------------------------------- cancel: no cancel once the player ignored two asks
create or replace function public.cancel_booking(p_booking uuid)
 RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','private'
AS $function$
declare b public.bookings; s public.sessions; ch int; late boolean; ns text;
begin
  select * into b from public.bookings where id=p_booking;
  if not found or b.player_id<>auth.uid() then raise exception 'Booking not found'; end if;
  if b.status not in ('requested','confirmed') then raise exception 'This booking cannot be cancelled'; end if;
  select * into s from public.sessions where id=b.session_id;
  if s.starts_at<=now() then raise exception 'This session already started'; end if;
  if b.status='confirmed' and b.rsvp is null and b.rsvp_ask_count>=2 then
    raise exception 'You have been asked to confirm twice. Either confirm, or the session is counted against you.';
  end if;
  select coalesce(nullif(value,'')::int,0) into ch from public.settings where key='cancel_hours';
  late := b.status='confirmed' and s.starts_at < now()+make_interval(hours=>coalesce(ch,0));
  ns := case when late then 'late_cancelled' else 'cancelled' end;
  update public.bookings set status=ns where id=p_booking;
  return ns;
end $function$;

-- ---------------------------------------------------------------- rsvp answer: no "not coming" once two asks were ignored
create or replace function public.set_attendance_rsvp(p_booking uuid, p_rsvp text)
 RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','private'
AS $function$
declare b public.bookings; s public.sessions; nm text; ans text;
begin
  ans := lower(coalesce(p_rsvp,''));
  if ans not in ('yes','no') then raise exception 'Answer must be yes or no'; end if;
  select * into b from public.bookings where id = p_booking;
  if not found or b.player_id <> auth.uid() then raise exception 'Booking not found'; end if;
  if b.status <> 'confirmed' then raise exception 'This booking is not confirmed'; end if;
  select * into s from public.sessions where id = b.session_id;
  if s.starts_at <= now() then raise exception 'This session already started'; end if;
  if ans='no' and b.rsvp_ask_count>=2 then
    raise exception 'You have been asked twice already. Either confirm, or the session is counted against you.';
  end if;
  update public.bookings set rsvp = ans, rsvp_at = now(), attendance_confirmed = (ans = 'yes') where id = p_booking;
  select coalesce(nullif(full_name,''), email, 'A player') into nm from public.profiles where id = b.player_id;
  if ans = 'no' then
    perform private.notify_staff('Not coming - call ' || nm,
      nm || ' says he is NOT coming to ' || s.title || ' on ' || private.fmt_when(s.starts_at) || '. Call him to check whether it is real, then free the spot or keep him in.',
      'rsvp_no', b.id, '#/staff/attendance', 'rsvp_no:' || b.id || ':' || extract(epoch from now())::bigint);
  else
    perform private.notify_staff('Coming - ' || nm,
      nm || ' confirmed he is coming to ' || s.title || ' on ' || private.fmt_when(s.starts_at) || '.',
      'rsvp_yes', b.id, '#/staff/attendance', 'rsvp_yes:' || b.id || ':' || extract(epoch from now())::bigint);
  end if;
  return ans;
end $function$;

-- ---------------------------------------------------------------- partners on my session (for the group choice card)
create or replace function public.session_partners(p_session uuid)
 RETURNS TABLE(player_id uuid, full_name text, rsvp text, status text)
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  select b.player_id, coalesce(nullif(p.full_name,''), p.email, 'Player') as full_name, b.rsvp, b.status
  from public.bookings b join public.profiles p on p.id=b.player_id
  where b.session_id=p_session
    and b.player_id <> auth.uid()
    and exists (select 1 from public.bookings mine where mine.session_id=p_session and mine.player_id=auth.uid())
  order by b.created_at;
$function$;

-- ---------------------------------------------------------------- group choice: keep alone, or cancel the session
create or replace function public.keep_group_session(p_booking uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','private'
AS $function$
declare b public.bookings; s public.sessions; r record; n int := 0; nm text; pn text;
begin
  select * into b from public.bookings where id=p_booking;
  if not found or b.player_id<>auth.uid() then raise exception 'Booking not found'; end if;
  if b.status<>'confirmed' then raise exception 'This booking is not confirmed'; end if;
  if coalesce(b.rsvp,'')<>'yes' then raise exception 'Confirm you are coming first'; end if;
  select * into s from public.sessions where id=b.session_id;
  if s.status<>'scheduled' or s.starts_at<=now() then raise exception 'This session is no longer open'; end if;
  select coalesce(nullif(full_name,''),email,'the player') into nm from public.profiles where id=auth.uid();
  for r in select x.id, x.player_id, x.status st from public.bookings x
            where x.session_id=b.session_id and x.id<>b.id and x.status in ('requested','confirmed') and coalesce(x.rsvp,'')<>'yes' loop
    update public.bookings set archived_prev_status=r.st, status='cancelled', updated_at=now() where id=r.id;
    select coalesce(nullif(full_name,''),email,'Player') into pn from public.profiles where id=r.player_id;
    perform private.notify(r.player_id,'Session cancelled',
      'Your group session on '||private.fmt_when(s.starts_at)||' was cancelled because you did not confirm. Your session credit stays in your account.',
      'group_cancelled', r.id, '#/app/sessions', 'grp_can:'||r.id||':'||extract(epoch from now())::bigint);
    perform private.notify_staff('Group partner removed',
      nm||' kept the session on '||private.fmt_when(s.starts_at)||'. '||pn||' did not confirm and was taken off it.',
      'group_keep', b.id, '#/staff/attendance', 'grp_keep:'||r.id||':'||extract(epoch from now())::bigint, s.coach_id);
    n := n + 1;
  end loop;
  update public.bookings set group_choice_at=now() where id=b.id;
  perform private.notify(auth.uid(),'Session is yours',
    'You kept '||s.title||' on '||private.fmt_when(s.starts_at)||'. Your coach will see you on court.',
    'group_kept', b.id, '#/app/sessions?b='||b.id, 'grp_kept:'||b.id);
  insert into public.audit_log(actor,actor_name,action,entity,entity_id,summary,detail)
  values(auth.uid(),nm,'group_keep','bookings',b.id::text, nm||' kept a group session on '||private.fmt_when(s.starts_at)||'; '||n||' partner(s) removed',
    jsonb_build_object('session',s.id,'removed',n));
  return jsonb_build_object('ok',true,'removed',n);
end $function$;

create or replace function public.cancel_group_session(p_booking uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','private'
AS $function$
declare b public.bookings; s public.sessions; r record; n int := 0; nm text; who int;
begin
  select * into b from public.bookings where id=p_booking;
  if not found or b.player_id<>auth.uid() then raise exception 'Booking not found'; end if;
  if b.status<>'confirmed' then raise exception 'This booking is not confirmed'; end if;
  select * into s from public.sessions where id=b.session_id;
  if s.status<>'scheduled' or s.starts_at<=now() then raise exception 'This session is no longer open'; end if;
  select coalesce(nullif(full_name,''),email,'the player') into nm from public.profiles where id=auth.uid();
  select count(*) into who from public.bookings where session_id=s.id and status in ('requested','confirmed','attended');
  -- cancel the whole session: the group is not happening
  perform set_config('request.jwt.claims',(coalesce(current_setting('request.jwt.claims',true),'{}')::jsonb || '{"role":"service_role"}')::text, true);
  update public.sessions set status='cancelled' where id=s.id;
  update public.bookings set archived_prev_status=status, status='cancelled', updated_at=now(), group_choice_at=now()
    where session_id=s.id and status in ('requested','confirmed');
  perform private.notify(auth.uid(),'Session cancelled',
    'You cancelled '||s.title||' on '||private.fmt_when(s.starts_at)||'. Your session credit stays in your account.',
    'group_cancelled', b.id, '#/app/sessions', 'grp_self:'||b.id);
  perform private.notify_staff('Session cancelled by a player',
    nm||' cancelled the group session on '||private.fmt_when(s.starts_at)||' because the partner did not confirm. The court and the coach are free again.',
    'group_cancel', b.id, '#/staff/sessions', 'grp_cxl:'||b.id, s.coach_id);
  insert into public.audit_log(actor,actor_name,action,entity,entity_id,summary,detail)
  values(auth.uid(),nm,'group_cancel','sessions',s.id::text, nm||' cancelled a group session on '||private.fmt_when(s.starts_at)||' ('||who||' booked)',
    jsonb_build_object('session',s.id,'booked',who));
  return jsonb_build_object('ok',true,'session',s.id);
end $function$;

-- ---------------------------------------------------------------- freeze requests
create or replace function public.request_freeze(p_reason text)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','private'
AS $function$
declare me uuid:=auth.uid(); st text; rid uuid; nm text; leftn int; bal numeric;
begin
  if me is null then raise exception 'Not signed in'; end if;
  select status, coalesce(nullif(full_name,''),email,'A player') into st, nm from public.profiles where id=me;
  if st='frozen' then raise exception 'Your account is already frozen'; end if;
  if st<>'active' then raise exception 'Your account is not active'; end if;
  if exists(select 1 from public.freeze_requests where player_id=me and status='requested') then
    raise exception 'You already have a freeze request waiting for the academy';
  end if;
  insert into public.freeze_requests(player_id,kind,reason) values(me,'freeze',nullif(trim(p_reason),'')) returning id into rid;
  leftn := private.sessions_left(me);
  bal := private.player_balance(me);
  perform private.notify_staff('Freeze request',
    nm||' asked to freeze his account. '||leftn||' session(s) left, balance '||trim(to_char(coalesce(bal,0),'FM999,999,990.##'))||' EGP. Approve or decline it on the Players page.',
    'freeze_staff', rid, '#/staff/players?freeze='||rid, 'frz_stf:'||rid);
  perform private.notify(me,'Freeze request sent',
    'The academy will review your request. Your sessions and your balance stay in your account either way.',
    'freeze_requested', rid, '#/app/profile', 'frz_req:'||rid);
  insert into public.audit_log(actor,actor_name,action,entity,entity_id,summary)
  values(me,nm,'freeze_request','players',me::text, nm||' requested a freeze'||coalesce(': '||nullif(trim(p_reason),''),''));
  return rid;
end $function$;

create or replace function public.decide_freeze(p_id uuid, p_approve boolean, p_note text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','private'
AS $function$
declare fr public.freeze_requests; nm text; me uuid:=auth.uid(); n int:=0; leftn int; bal numeric; mine text;
begin
  if not (public.has_perm('players.manage') or public.has_perm('staff.manage')) then raise exception 'Only the academy can decide a freeze'; end if;
  select * into fr from public.freeze_requests where id=p_id for update;
  if not found then raise exception 'Request not found'; end if;
  if fr.status<>'requested' then raise exception 'This request was already answered'; end if;
  select coalesce(nullif(full_name,''),email,'Player') into nm from public.profiles where id=fr.player_id;
  select coalesce(nullif(full_name,''),email,'the academy') into mine from public.profiles where id=me;
  if p_approve then
    perform set_config('request.jwt.claims',(coalesce(current_setting('request.jwt.claims',true),'{}')::jsonb || '{"role":"service_role"}')::text, true);
    update public.profiles set status='frozen', frozen_at=now() where id=fr.player_id;
    update public.bookings b set archived_prev_status=b.status, status='cancelled', updated_at=now()
      from public.sessions s
     where s.id=b.session_id and b.player_id=fr.player_id and b.status in ('requested','confirmed') and s.ends_at>now();
    get diagnostics n = row_count;
    leftn := private.sessions_left(fr.player_id);
    bal := private.player_balance(fr.player_id);
    update public.freeze_requests set status='approved', decided_by=me, decided_at=now(), note=nullif(trim(p_note),'') where id=p_id;
    perform private.notify(fr.player_id,'Your account is frozen ❄️',
      'Your freeze is approved. You are off the schedule'||case when n>0 then ' and '||n||' upcoming booking(s) were cancelled' else '' end||'. '
      ||'Your '||leftn||' remaining session(s) and your balance stay in your account. Come back whenever you want: open the app and tap "I want to come back", or ask the academy for a refund.',
      'freeze_approved', p_id, '#/app/profile', 'frz_ok:'||p_id);
    insert into public.audit_log(actor,actor_name,action,entity,entity_id,summary,detail)
    values(me,mine,'freeze_approve','players',fr.player_id::text, nm||': freeze approved, '||n||' upcoming booking(s) cancelled',
      jsonb_build_object('request',p_id,'cancelled_bookings',n,'sessions_left',leftn,'balance',bal,'note',p_note));
  else
    update public.freeze_requests set status='declined', decided_by=me, decided_at=now(), note=nullif(trim(p_note),'') where id=p_id;
    perform private.notify(fr.player_id,'Freeze request declined',
      'The academy did not approve the freeze'||coalesce(' for now: '||nullif(trim(p_note),''),'.')||' Talk to them if you need something different.',
      'freeze_declined', p_id, '#/app/profile', 'frz_no:'||p_id);
    insert into public.audit_log(actor,actor_name,action,entity,entity_id,summary,detail)
    values(me,mine,'freeze_decline','players',fr.player_id::text, nm||': freeze declined', jsonb_build_object('request',p_id,'note',p_note));
  end if;
  return jsonb_build_object('ok',true,'approved',p_approve,'cancelled',n);
end $function$;

create or replace function public.end_freeze(p_user uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','private'
AS $function$
declare me uuid:=auth.uid(); nm text; r record; n_ok int:=0; n_skip int:=0; mine text;
begin
  if not (public.has_perm('players.manage') or public.has_perm('staff.manage')) then raise exception 'Only the academy can end a freeze'; end if;
  select coalesce(nullif(full_name,''),email,'Player') into nm from public.profiles where id=p_user and status='frozen';
  if nm is null then raise exception 'That player is not frozen'; end if;
  select coalesce(nullif(full_name,''),email,'the academy') into mine from public.profiles where id=me;
  perform set_config('request.jwt.claims',(coalesce(current_setting('request.jwt.claims',true),'{}')::jsonb || '{"role":"service_role"}')::text, true);
  update public.profiles set status='active', frozen_at=null where id=p_user;
  for r in
    select b.id, b.archived_prev_status prev, s.status sstatus, s.ends_at, s.capacity,
      (select count(*) from public.bookings x where x.session_id=b.session_id and x.status in ('requested','confirmed','attended')) taken
    from public.bookings b join public.sessions s on s.id=b.session_id
    where b.player_id=p_user and b.archived_prev_status is not null and b.status='cancelled'
    for update of b
  loop
    if r.sstatus='scheduled' and r.ends_at>now() and r.taken<r.capacity then
      update public.bookings set status=r.prev, archived_prev_status=null, updated_at=now() where id=r.id;
      n_ok:=n_ok+1;
    else
      update public.bookings set archived_prev_status=null where id=r.id;
      n_skip:=n_skip+1;
    end if;
  end loop;
  update public.freeze_requests set status='ended', ended_at=now(), ended_by=me where player_id=p_user and status='approved';
  perform private.notify(p_user,'Welcome back 🎾',
    'Your account is active again. '||case when n_ok>0 then n_ok||' of your earlier booking(s) were put back. ' else '' end||'Your sessions and balance are unchanged. Check My sessions and book a slot.',
    'freeze_ended', p_user, '#/app/sessions', 'frz_end:'||p_user||':'||extract(epoch from now())::bigint);
  insert into public.audit_log(actor,actor_name,action,entity,entity_id,summary,detail)
  values(me,mine,'freeze_end','players',p_user::text, nm||': freeze ended, '||n_ok||' booking(s) put back, '||n_skip||' not restorable',
    jsonb_build_object('restored',n_ok,'not_restored',n_skip));
  return jsonb_build_object('ok',true,'restored',n_ok,'not_restored',n_skip);
end $function$;

create or replace function public.request_return()
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','private'
AS $function$
declare me uuid:=auth.uid(); st text; rid uuid; nm text;
begin
  if me is null then raise exception 'Not signed in'; end if;
  select status, coalesce(nullif(full_name,''),email,'A player') into st, nm from public.profiles where id=me;
  if st<>'frozen' then raise exception 'Your account is not frozen'; end if;
  if exists(select 1 from public.freeze_requests where player_id=me and status='requested' and kind='return') then
    raise exception 'You already asked to come back. The academy will call you.';
  end if;
  insert into public.freeze_requests(player_id,kind,reason) values(me,'return','Wants to come back') returning id into rid;
  perform private.notify_staff('Coming back',
    nm||' wants to come back from his freeze. End the freeze from the Players page and his bookings are put back.',
    'return_staff', rid, '#/staff/players?freeze='||rid, 'ret_stf:'||rid);
  perform private.notify(me,'Request sent',
    'The academy knows you want to come back. They will call you and switch your account back on.',
    'return_requested', rid, '#/app/profile', 'ret_req:'||rid);
  insert into public.audit_log(actor,actor_name,action,entity,entity_id,summary)
  values(me,nm,'return_request','players',me::text, nm||' asked to come back from a freeze');
  return rid;
end $function$;

-- ---------------------------------------------------------------- reminders: asks, group choice, unpaid removal
create or replace function public.run_reminders()
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','private'
AS $function$
declare r record; today date := (now() at time zone 'Africa/Cairo')::date; n int; askn int; leftn int; bal numeric; pn text; pfirst text;
begin
  -- daily confirmation ask, once per booking per day, until two days before the session.
  -- after two unanswered asks the wording changes and the player can no longer cancel.
  if (now() at time zone 'Africa/Cairo')::time >= time '18:00' then
    for r in select b.id bid, b.player_id, b.rsvp_ask_count asks, s.title, s.starts_at,
                    (s.starts_at at time zone 'Africa/Cairo')::date as sday
             from public.bookings b join public.sessions s on s.id=b.session_id
             where b.status='confirmed' and s.status='scheduled' and b.rsvp is null
               and s.starts_at > now() + interval '48 hours'
               and (s.starts_at at time zone 'Africa/Cairo')::date > today loop
      askn := coalesce(r.asks,0) + 1;
      if askn >= 3 then
        perform private.notify(r.player_id,
          'Confirm your session 🎾',
          r.title||' · '||private.fmt_when(r.starts_at)||'. You have been asked twice and did not answer. Either confirm you are coming, or the session is counted against you. Cancelling is no longer possible.',
          'reminder_rsvp', r.bid, '#/app/sessions?b='||r.bid, 'rsvp_ask:'||r.bid||':'||today);
      else
        perform private.notify(r.player_id,
          case when r.sday = today + 1 then 'Are you coming tomorrow? 🎾' else 'Are you coming? 🎾' end,
          r.title||' · '||private.fmt_when(r.starts_at)||'. Tap to answer yes or no. If you do not answer, your place stays booked.',
          'reminder_rsvp', r.bid, '#/app/sessions?b='||r.bid, 'rsvp_ask:'||r.bid||':'||today);
      end if;
      update public.bookings set rsvp_asked_at = now(), rsvp_ask_count = askn where id = r.bid;
    end loop;
  end if;

  -- inside 48 hours: a group where one confirmed and the other did not answer -> the confirmed one chooses
  for r in select b.id bid, b.player_id, s.title, s.starts_at,
                  (select string_agg(coalesce(nullif(p.full_name,''),p.email,'Player'), ', ')
                     from public.bookings x join public.profiles p on p.id=x.player_id
                    where x.session_id=s.id and x.id<>b.id and x.status in ('requested','confirmed') and x.rsvp is null) waiting
           from public.bookings b join public.sessions s on s.id=b.session_id
           where b.status='confirmed' and b.rsvp='yes' and s.status='scheduled'
             and s.starts_at > now() and s.starts_at <= now() + interval '48 hours'
             and exists (select 1 from public.bookings x where x.session_id=s.id and x.id<>b.id and x.status in ('requested','confirmed') and x.rsvp is null)
             and b.group_choice_at is null loop
    perform private.notify(r.player_id,'Your partner has not confirmed 🤝',
      r.title||' · '||private.fmt_when(r.starts_at)||'. '||coalesce(r.waiting,'Your partner')||' did not confirm. Do you keep the session on your own, or cancel it? Tap to choose.',
      'group_choice', r.bid, '#/app/sessions?b='||r.bid||'&choice=1', 'grp_offer:'||r.bid||':'||extract(epoch from r.starts_at)::bigint);
    perform private.notify_staff('Group waiting on one player',
      'A group session on '||private.fmt_when(r.starts_at)||' has one player confirmed and one silent. The confirmed player was asked to keep it or cancel it.',
      'group_wait', r.bid, '#/staff/attendance', 'grp_wait:'||r.bid||':'||extract(epoch from r.starts_at)::bigint);
    update public.bookings set group_choice_at = now() where id=r.bid;
  end loop;

  -- inside 48 hours: nobody answered at all -> tell the academy once
  for r in select s.id sid, s.title, s.starts_at, count(*) n
           from public.sessions s join public.bookings b on b.session_id=s.id
           where s.status='scheduled' and s.starts_at > now() and s.starts_at <= now() + interval '48 hours'
             and b.status='confirmed'
           group by s.id, s.title, s.starts_at
           having count(*) filter (where b.rsvp is not null) = 0 loop
    perform private.notify_staff('Nobody confirmed',
      r.n||' player(s) booked '||r.title||' on '||private.fmt_when(r.starts_at)||' and none of them answered. Call them or free the spots.',
      'no_answer_staff', r.sid, '#/staff/attendance', 'noans:'||r.sid||':'||extract(epoch from r.starts_at)::bigint);
  end loop;

  -- 48 hours before the session: unpaid players come off the schedule
  for r in select b.id bid, b.player_id, b.status st, s.title, s.starts_at, private.player_balance(b.player_id) bal
           from public.bookings b join public.sessions s on s.id=b.session_id
           where b.status='confirmed' and s.status='scheduled'
             and s.starts_at > now() and s.starts_at <= now() + interval '48 hours'
             and private.player_balance(b.player_id) > 0
             and not exists (select 1 from public.payments p where p.player_id=b.player_id and p.status='pending') loop
    update public.bookings set archived_prev_status=r.st, status='removed_unpaid', unpaid_removed_at=now(), updated_at=now() where id=r.bid;
    select coalesce(nullif(full_name,''),email,'Player') into pn from public.profiles where id=r.player_id;
    perform private.notify(r.player_id,'Removed from the schedule 💳',
      'You were taken off '||r.title||' on '||private.fmt_when(r.starts_at)||' because your payment is not in yet ('||trim(to_char(r.bal,'FM999,999,990.##'))||' EGP outstanding). Pay, then book again or talk to the academy.',
      'unpaid_removed', r.bid, '#/app/pay', 'unpaid:'||r.bid);
    perform private.notify_staff('Removed, unpaid',
      pn||' was taken off '||r.title||' on '||private.fmt_when(r.starts_at)||' — '||trim(to_char(r.bal,'FM999,999,990.##'))||' EGP still owed 48 hours before the session.',
      'unpaid_staff', r.bid, '#/staff/bookings', 'unpaid_stf:'||r.bid, null);
    insert into public.audit_log(actor,actor_name,action,entity,entity_id,summary,detail)
    values(null,'system','unpaid_removed','bookings',r.bid::text, pn||': removed from '||r.title||' 48h before the session, '||trim(to_char(r.bal,'FM999,999,990.##'))||' EGP unpaid',
      jsonb_build_object('player',r.player_id,'balance',r.bal));
  end loop;

  -- one hour before: a nudge only, never a question, and never for someone who said no
  for r in select b.id bid,b.player_id,s.title,s.starts_at from public.bookings b join public.sessions s on s.id=b.session_id
           where b.status='confirmed' and s.status='scheduled' and b.rsvp is distinct from 'no'
             and s.starts_at>now() and s.starts_at<=now()+interval '1 hour' loop
    perform private.notify(r.player_id,'Session in one hour 🎾','Your training session starts in one hour. See you on court!','reminder_1h',r.bid,'#/app/sessions?b='||r.bid,'rem1:'||r.bid);
  end loop;

  for r in select c.id cid,c.player_id,c.due_date,c.label from public.credits c where c.due_date between current_date and current_date+2 and private.player_balance(c.player_id)>0 loop
    perform private.notify(r.player_id,'Payment deadline approaching ⏳','Your payment for '||r.label||' is due on '||to_char(r.due_date,'FMDD FMMon')||'. Remaining balance: '||trim(to_char(private.player_balance(r.player_id),'FM999,999,990.##'))||' EGP.','payment_deadline',r.cid,'#/app/pay','due:'||r.cid||':'||r.due_date);
  end loop;
  if extract(dow from now() at time zone 'Africa/Cairo')=0 then
    for r in select p.id pid, private.player_balance(p.id) bal from public.profiles p where p.role='player' and p.status='active' loop
      if r.bal>0 then
        perform private.notify(r.pid,'Outstanding balance 💳','You have '||trim(to_char(r.bal,'FM999,999,990.##'))||' EGP left to pay. You can pay with InstaPay from the app.','payment_reminder',null,'#/app/pay','owed:'||r.pid||':'||to_char(now() at time zone 'Africa/Cairo','IYYY-IW'));
      end if;
    end loop;
  end if;
  for r in select p.id pid, private.sessions_left(p.id) left,
                  (select min(c.expires_on) from public.credits c where c.player_id=p.id and c.expires_on>=current_date) exp
           from public.profiles p where p.role='player' and p.status='active' loop
    if r.left in (1,2) then
      perform private.notify(r.pid,'Package running low ⚠️','You have '||r.left||' session'||case when r.left=1 then '' else 's' end||' left in your package. Renew from the app to keep your training going.','package_low',null,'#/app/pay','low:'||r.pid||':'||r.left||':'||coalesce(r.exp::text,'none'));
    end if;
  end loop;
  for r in select p.id pid, private.sessions_left(p.id) left,
                  (select min(c.expires_on) from public.credits c where c.player_id=p.id and c.expires_on>=current_date) exp
           from public.profiles p where p.role='player' and p.status='active' loop
    if r.exp is not null and r.left > 0 and r.exp > current_date and r.exp <= current_date+3 then
      perform private.notify(r.pid,'Package expires soon ⏳','Your package expires on '||to_char(r.exp,'FMDD FMMon')||' and you still have '||r.left||' session'||case when r.left=1 then '' else 's' end||' left. Renew from the app to keep your spot.','package_expiry',null,'#/app/pay','renew3:'||r.pid||':'||r.exp);
    end if;
    if r.exp is not null and r.left > 0 and r.exp = current_date then
      perform private.notify(r.pid,'Package expires today ⏳','Your package expires today and you still have '||r.left||' session'||case when r.left=1 then '' else 's' end||' left. Renew from the app to keep your spot.','package_expiry',null,'#/app/pay','renew0:'||r.pid||':'||r.exp);
    end if;
  end loop;

  for r in select s.id sid, s.title, s.starts_at, s.level,
                  (s.capacity - coalesce((select count(*) from public.bookings b where b.session_id = s.id and b.status in ('requested','confirmed','attended')), 0))::int spots
           from public.sessions s
           where s.status = 'scheduled' and s.capacity > 1
             and s.starts_at > now() + interval '3 hours' and s.starts_at <= now() + interval '3 days'
             and (s.capacity - coalesce((select count(*) from public.bookings b where b.session_id = s.id and b.status in ('requested','confirmed','attended')), 0)) > 0 loop
    perform private.notify_players(r.sid, r.title, r.starts_at, r.level, r.spots);
  end loop;
end $function$;
