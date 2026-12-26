-- One aggregate per Bangkok day. No user, device or request identifiers.
create table public.scntun_daily_totals (
  day date primary key,
  visits bigint not null default 0,
  views bigint not null default 0
);
alter table public.scntun_daily_totals enable row level security;
revoke all on public.scntun_daily_totals from public, anon, authenticated;
grant select, insert, update on public.scntun_daily_totals to service_role;
create function public.scntun_record_view(previous_day text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare d date := (now() at time zone 'Asia/Bangkok')::date;
begin
  insert into public.scntun_daily_totals as v (day,visits,views)
    values(d,case when previous_day=d::text then 0 else 1 end,1)
    on conflict(day) do update set views=v.views+1, visits=v.visits+excluded.visits;
  return (select jsonb_build_object('day',d,'visitors',max(visits) filter(where day=d),'views',max(views) filter(where day=d),'since',min(day),'total',sum(views)) from public.scntun_daily_totals);
end $$;
revoke all on function public.scntun_record_view(text) from public, anon, authenticated;
grant execute on function public.scntun_record_view(text) to service_role;
