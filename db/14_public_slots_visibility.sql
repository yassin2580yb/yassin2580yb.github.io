create or replace view public.public_slots as
select s.id, s.title, s.kind, s.level, s.starts_at, s.ends_at, s.capacity,
  greatest(s.capacity - coalesce((select count(*) from public.bookings b where b.session_id = s.id and b.status in ('requested','confirmed','attended')), 0), 0)::int as spots_left,
  (select p.full_name from public.profiles p where p.id = s.coach_id) as coach_name
from public.sessions s
where s.status = 'scheduled' and s.visibility = 'public'
  and s.starts_at > now() and s.starts_at < (now() + interval '14 days');
