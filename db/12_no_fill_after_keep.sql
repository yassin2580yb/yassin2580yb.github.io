-- A group seat freed by a partner who did not confirm is never offered to anyone else.
alter table public.sessions add column if not exists fill_closed boolean not null default false;

create or replace view public.v_sessions as
 SELECT id, title, kind, level, starts_at, ends_at, coach_id, court_id, capacity, status, notes, summary, created_by, created_at,
    coach_name, court_name, booked, my_booking_id, my_booking_status,
    (EXISTS ( SELECT 1 FROM coach_blocks cb WHERE ((cb.coach_id = v.coach_id) AND (cb.block_date = ((v.starts_at AT TIME ZONE 'Africa/Cairo'::text))::date)))) AS coach_blocked,
    fill_closed
   FROM ( SELECT s.id, s.title, s.kind, s.level, s.starts_at, s.ends_at, s.coach_id, s.court_id, s.capacity, s.status, s.notes, s.summary, s.created_by, s.created_at,
            ( SELECT p.full_name FROM profiles p WHERE (p.id = s.coach_id)) AS coach_name,
            ( SELECT c.name FROM courts c WHERE (c.id = s.court_id)) AS court_name,
            (COALESCE(( SELECT count(*) AS count FROM bookings b WHERE ((b.session_id = s.id) AND (b.status = ANY (ARRAY['requested'::text, 'confirmed'::text, 'attended'::text])))), (0)::bigint))::integer AS booked,
            ( SELECT b.id FROM bookings b WHERE ((b.session_id = s.id) AND (b.player_id = auth.uid()))) AS my_booking_id,
            ( SELECT b.status FROM bookings b WHERE ((b.session_id = s.id) AND (b.player_id = auth.uid()))) AS my_booking_status,
            s.fill_closed
           FROM sessions s
          WHERE (is_active_member() AND ((my_role() <> 'coach'::text) OR (s.coach_id = auth.uid())))) v;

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
  if s.fill_closed then raise exception 'This session is not open for booking'; end if;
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

create or replace function public.staff_book_player(p_session uuid, p_player uuid)
 RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','private'
AS $function$
declare s public.sessions; booked int; left_n int; bid uuid; tot int; usd int; bkd int;
begin
  if auth.uid() is null or not public.has_perm('bookings.manage') then raise exception 'You do not have permission to book players'; end if;
  if not exists(select 1 from public.profiles where id=p_player and role='player' and status='active') then raise exception 'That player account is not active'; end if;
  select * into s from public.sessions where id=p_session for update;
  if not found or s.status<>'scheduled' then raise exception 'This session is not available'; end if;
  if s.fill_closed then raise exception 'This session is not open for booking'; end if;
  if s.ends_at<=now() then raise exception 'This session already ended'; end if;
  if exists(select 1 from public.bookings where session_id=p_session and player_id=p_player and status in ('requested','confirmed','attended')) then raise exception 'This player is already booked on this session'; end if;
  select count(*) into booked from public.bookings where session_id=p_session and status in ('requested','confirmed','attended');
  if booked>=s.capacity then raise exception 'This session is full'; end if;
  select coalesce(sum(sessions),0), coalesce(sum(used_before),0) into tot, usd from public.credits where player_id=p_player and expires_on>=current_date;
  select count(*) into bkd from public.bookings b join public.sessions x on x.id=b.session_id where b.player_id=p_player and b.status in ('requested','confirmed') and x.ends_at>=now() and x.status='scheduled';
  left_n := tot - usd - private.sessions_left_used(p_player);
  if left_n<=0 then raise exception 'This player has no sessions left. Add sessions to his account first.'; end if;
  insert into public.bookings(session_id,player_id,status) values(p_session,p_player,'confirmed')
    on conflict (session_id,player_id) do update set status='confirmed', attendance_confirmed=false, rsvp=null, rsvp_at=null, rsvp_asked_at=null, updated_at=now()
    returning id into bid;
  return bid;
end $function$;

-- keep: the freed seat is held for the player who kept the session, never opened to others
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
      nm||' kept the session on '||private.fmt_when(s.starts_at)||'. '||pn||' did not confirm and was taken off it. The seat stays closed: nobody else can take it.',
      'group_keep', b.id, '#/staff/attendance', 'grp_keep:'||r.id||':'||extract(epoch from now())::bigint, s.coach_id);
    n := n + 1;
  end loop;
  update public.sessions set fill_closed=true where id=s.id;
  update public.bookings set group_choice_at=now() where id=b.id;
  perform private.notify(auth.uid(),'Session is yours',
    'You kept '||s.title||' on '||private.fmt_when(s.starts_at)||'. Your coach will see you on court.',
    'group_kept', b.id, '#/app/sessions?b='||b.id, 'grp_kept:'||b.id);
  insert into public.audit_log(actor,actor_name,action,entity,entity_id,summary,detail)
  values(auth.uid(),nm,'group_keep','bookings',b.id::text, nm||' kept a group session on '||private.fmt_when(s.starts_at)||'; '||n||' partner(s) removed, seat closed',
    jsonb_build_object('session',s.id,'removed',n));
  return jsonb_build_object('ok',true,'removed',n);
end $function$;

-- slot alerts never advertise a closed session
create or replace function private.notify_players(sid uuid, ttl text, starts timestamp with time zone, lvl text, spots integer)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public','private'
AS $function$
declare r record;
begin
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
