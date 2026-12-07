-- Esquema inicial do portal, aplicado e testado em homologação.
-- Usar em projeto dedicado e revisar antes de ativar.
begin;
create schema if not exists portal_private;
revoke all on schema portal_private from public,anon,authenticated;
grant usage on schema portal_private to authenticated;
alter default privileges for role postgres in schema public revoke select,insert,update,delete on tables from anon,authenticated,service_role;
alter default privileges for role postgres in schema public revoke execute on functions from public,anon,authenticated,service_role;
alter default privileges for role postgres in schema public revoke usage,select on sequences from anon,authenticated,service_role;
create table public.access_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null check(role in ('admin','client')),
 display_name text not null check(length(display_name) between 1 and 150),
 active boolean not null default true
);
alter table public.access_profiles enable row level security;
revoke all on public.access_profiles from public,anon,authenticated;
grant select on public.access_profiles to authenticated;

-- A identidade e o papel vêm do servidor; nenhum usuário pode alterar seu próprio papel.
create function portal_private.portal_is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce((select auth.jwt()->>'aal'),'')='aal2'
and exists(select 1 from public.access_profiles p where p.user_id=(select auth.uid()) and p.role='admin' and p.active) $$;
revoke all on function portal_private.portal_is_admin() from public,anon;
grant execute on function portal_private.portal_is_admin() to authenticated;

create function portal_private.portal_is_client() returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce((select auth.jwt()->>'aal'),'')='aal2'
and exists(select 1 from public.access_profiles p where p.user_id=(select auth.uid()) and p.role='client' and p.active) $$;
revoke all on function portal_private.portal_is_client() from public,anon;
grant execute on function portal_private.portal_is_client() to authenticated;

create policy profile_self on public.access_profiles for select to authenticated
using (user_id=(select auth.uid()) and active and coalesce((select auth.jwt()->>'aal'),'')='aal2');
create policy profile_admin on public.access_profiles for select to authenticated
using ((select portal_private.portal_is_admin()));

create function portal_private.portal_set_client_active(target uuid, enabled boolean) returns void
language plpgsql security definer set search_path = ''
as $$ begin
 if not portal_private.portal_is_admin() then raise exception 'Acesso negado' using errcode='42501'; end if;
 update public.access_profiles set active=enabled where user_id=target and role='client';
 if not found then raise exception 'Cliente não localizado'; end if;
end $$;
revoke all on function portal_private.portal_set_client_active(uuid,boolean) from public,anon;
grant execute on function portal_private.portal_set_client_active(uuid,boolean) to authenticated;
create function public.portal_set_client_active(target uuid, enabled boolean) returns void
language sql security invoker set search_path='' as $$ select portal_private.portal_set_client_active(target,enabled) $$;
revoke all on function public.portal_set_client_active(uuid,boolean) from public,anon;
grant execute on function public.portal_set_client_active(uuid,boolean) to authenticated;

create table public.client_publications (
 id uuid primary key default gen_random_uuid(),
 client_id uuid not null references public.access_profiles(user_id) on delete cascade,
 category text not null check(category in ('Andamento processual','Documento','Solicitação de documentos','Audiência ou reunião','Honorários e pagamentos','Contrato','Comunicado','Anotação interna')),
 title text not null check(length(btrim(title)) between 1 and 160),
 body text not null check(length(btrim(body)) between 1 and 12000),
 event_date date,
 visibility text not null default 'internal' check(visibility in ('internal','draft','published')),
 updated_at timestamptz not null default now(),
 check(category <> 'Anotação interna' or visibility <> 'published')
);
create index client_publications_recipient on public.client_publications(client_id,visibility,updated_at desc);
alter table public.client_publications enable row level security;
revoke all on public.client_publications from public,anon,authenticated;
grant select,insert,update,delete on public.client_publications to authenticated;
create policy publication_admin_read on public.client_publications for select to authenticated using ((select portal_private.portal_is_admin()));
create policy publication_admin_insert on public.client_publications for insert to authenticated with check ((select portal_private.portal_is_admin()) and exists(select 1 from public.access_profiles p where p.user_id=client_id and p.role='client'));
create policy publication_admin_update on public.client_publications for update to authenticated using ((select portal_private.portal_is_admin())) with check ((select portal_private.portal_is_admin()) and exists(select 1 from public.access_profiles p where p.user_id=client_id and p.role='client'));
create policy publication_admin_delete on public.client_publications for delete to authenticated using ((select portal_private.portal_is_admin()));
create policy publication_client_read on public.client_publications for select to authenticated using (visibility='published' and client_id=(select auth.uid()) and (select portal_private.portal_is_client()));
create function portal_private.portal_touch_publication() returns trigger language plpgsql set search_path='' as $$ begin if new.client_id is distinct from old.client_id then raise exception 'O destinatário não pode ser alterado; crie outro registro.' using errcode='23514'; end if; new.updated_at=now(); return new; end $$;
revoke all on function portal_private.portal_touch_publication() from public,anon,authenticated;
create trigger publication_touch before update on public.client_publications for each row execute function portal_private.portal_touch_publication();

-- Auditoria de mutações, sem copiar conteúdo, títulos, documentos ou senhas.
create table portal_private.audit_events(
 id bigint generated always as identity primary key,
 occurred_at timestamptz not null default clock_timestamp(),
 actor_id uuid,
 target_id uuid not null,
 client_id uuid,
 action text not null check(action in ('publication_insert','publication_update','publication_delete','profile_update')),
 old_visibility text,
 new_visibility text
);
alter table portal_private.audit_events enable row level security;
revoke all on portal_private.audit_events from public,anon,authenticated;
create function portal_private.audit_publication() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if tg_op='DELETE' then
 insert into portal_private.audit_events(actor_id,target_id,client_id,action,old_visibility)
 values(auth.uid(),old.id,old.client_id,'publication_delete',old.visibility);
 return old;
 elsif tg_op='UPDATE' then
 insert into portal_private.audit_events(actor_id,target_id,client_id,action,old_visibility,new_visibility)
 values(auth.uid(),new.id,new.client_id,'publication_update',old.visibility,new.visibility);
 else
 insert into portal_private.audit_events(actor_id,target_id,client_id,action,new_visibility)
 values(auth.uid(),new.id,new.client_id,'publication_insert',new.visibility);
 end if;
 return new;
end $$;
revoke all on function portal_private.audit_publication() from public,anon,authenticated;
create trigger publication_audit after insert or update or delete on public.client_publications
for each row execute function portal_private.audit_publication();
create function portal_private.audit_profile() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if old.active is distinct from new.active or old.role is distinct from new.role then
 insert into portal_private.audit_events(actor_id,target_id,client_id,action,old_visibility,new_visibility)
 values(auth.uid(),new.user_id,new.user_id,'profile_update',old.role||':'||old.active::text,new.role||':'||new.active::text);
 end if;
 return new;
end $$;
revoke all on function portal_private.audit_profile() from public,anon,authenticated;
create trigger profile_audit after update on public.access_profiles for each row execute function portal_private.audit_profile();

-- Restringe função auxiliar de RLS automática, caso exista na instalação.
do $$ begin if to_regprocedure('public.rls_auto_enable()') is not null then execute 'revoke execute on function public.rls_auto_enable() from public,anon,authenticated'; end if; end $$;
commit;
-- Criar perfis e usuários apenas por administração confiável. Cadastro público desativado.
-- AAL2 exigido para ler ou alterar publicações. Nenhuma chave secreta no site.
-- Antes do uso: testar MFA, autorização cruzada, revogação, dados internos, backups e recuperação.
