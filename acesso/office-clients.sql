begin;
create table public.office_clients(
 id uuid primary key default gen_random_uuid(),
 full_name text not null check(length(btrim(full_name)) between 1 and 180),
 email text check(email is null or length(email)<=254),
 phone text check(phone is null or length(phone)<=40),
 client_type text not null default 'pf' check(client_type in ('pf','pj')),
 archived boolean not null default false,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.office_clients enable row level security;
revoke all on public.office_clients from public,anon,authenticated;
grant select on public.office_clients to authenticated;
grant insert(full_name,email,phone,client_type) on public.office_clients to authenticated;
grant update(full_name,email,phone,client_type,archived) on public.office_clients to authenticated;
create policy office_clients_read on public.office_clients for select to authenticated using ((select portal_private.portal_is_admin()));
create policy office_clients_create on public.office_clients for insert to authenticated with check ((select portal_private.portal_is_admin()));
create policy office_clients_edit on public.office_clients for update to authenticated using ((select portal_private.portal_is_admin())) with check ((select portal_private.portal_is_admin()));
create index office_clients_name on public.office_clients(archived,full_name);
create function portal_private.office_client_touch() returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=now(); return new; end $$;
revoke all on function portal_private.office_client_touch() from public,anon,authenticated;
create trigger office_clients_touch before update on public.office_clients for each row execute function portal_private.office_client_touch();
create table portal_private.office_client_audit(
 id bigint generated always as identity primary key,
 occurred_at timestamptz not null default clock_timestamp(),
 actor_id uuid,
 record_id uuid not null,
 action text not null check(action in ('INSERT','UPDATE'))
);
alter table portal_private.office_client_audit enable row level security;
revoke all on portal_private.office_client_audit from public,anon,authenticated;
create function portal_private.office_client_log() returns trigger language plpgsql security definer set search_path='' as $$ begin insert into portal_private.office_client_audit(actor_id,record_id,action) values(auth.uid(),new.id,tg_op); return new; end $$;
revoke all on function portal_private.office_client_log() from public,anon,authenticated;
create trigger office_client_log after insert or update on public.office_clients for each row execute function portal_private.office_client_log();
commit;