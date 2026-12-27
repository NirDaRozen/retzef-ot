create schema retzef;
revoke all on schema retzef from public, anon, authenticated;
create table retzef.staff(uid uuid primary key references auth.users(id) on delete cascade, role text not null check(role in ('coordinator','intake')));
create table retzef.referrals(id bigint generated always as identity primary key, message_id text unique, data jsonb not null, revision int not null default 1);
create table retzef.audit(id bigint generated always as identity primary key, referral bigint, actor uuid, event_time timestamptz default now(), revision int);
alter table retzef.staff enable row level security;
alter table retzef.referrals enable row level security;
alter table retzef.audit enable row level security;
create function public.retzef_api(payload jsonb default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare
  member text;
  rec bigint;
  rev int;
  d jsonb;
  today date := (now() at time zone 'Asia/Jerusalem')::date;
begin
  select role into member from retzef.staff where uid=auth.uid();
  if member is null then raise insufficient_privilege; end if;
  if member='intake' then
    if coalesce(length(trim(payload->>'messageId')),0) not between 1 and 1000 then raise invalid_parameter_value; end if;
    insert into retzef.referrals(message_id,data) values(payload->>'messageId',
      jsonb_build_object('name',coalesce(nullif(left(payload->>'name',90),''),'להשלמת פרטים'),'type',coalesce(nullif(left(payload->>'type',90),''),'לבירור'),'state',0,'source','Outlook','date',today,'due',today+2,'owner','','log','[]'::jsonb))
    on conflict(message_id) do nothing returning id,revision into rec,rev;
    if rec is null then return '{"duplicate":true}'; end if;
  elsif payload is null then
    return coalesce((select jsonb_agg(data||jsonb_build_object('id',id,'revision',revision) order by id desc) from retzef.referrals),'[]');
  else
    if not (payload ?& array['name','type','date','state','owner','log']) or jsonb_typeof(payload->'log') <> 'array' or payload->>'state' not in ('0','1','2','3') or length(payload::text)>50000 then raise invalid_parameter_value; end if;
    d:=payload-'id'-'revision'-'source';
    if payload ? 'id' then
      update retzef.referrals set data=d||jsonb_build_object('source',data->>'source'),revision=revision+1 where id=(payload->>'id')::bigint and revision=(payload->>'revision')::int returning id,revision into rec,rev;
      if rec is null then raise serialization_failure; end if;
    else
      insert into retzef.referrals(data) values(d||'{"source":"ידנית"}'::jsonb) returning id,revision into rec,rev;
    end if;
  end if;
  insert into retzef.audit(referral,actor,revision) values(rec,auth.uid(),rev);
  return '{"saved":true}';
end $$;
revoke all on function public.retzef_api(jsonb) from public,anon;
grant execute on function public.retzef_api(jsonb) to authenticated;
