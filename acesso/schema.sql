-- Esquema de implantação inicial, ainda NÃO executado. Substitui a proposta anterior.
-- Usar em projeto dedicado e revisar antes de ativar.
begin;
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
create function public.portal_is_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce((select auth.jwt()->>'aal'),'')='aal2'
and exists(select 1 from public.access_profiles p where p.user_id=(select auth.uid()) and p.role='admin' and p.active) $$;
revoke all on function public.portal_is_admin() from public,anon;
grant execute on function public.portal_is_admin() to authenticated;

create function public.portal_is_client() returns boolean
language sql stable security definer set search_path = ''
as $$ select coalesce((select auth.jwt()->>'aal'),'')='aal2'
and exists(select 1 from public.access_profiles p where p.user_id=(select auth.uid()) and p.role='client' and p.active) $$;
revoke all on function public.portal_is_client() from public,anon;
grant execute on function public.portal_is_client() to authenticated;

create policy profile_self on public.access_profiles for select to authenticated
using (user_id=(select auth.uid()) and active);
create policy profile_admin on public.access_profiles for select to authenticated
using ((select public.portal_is_admin()));

create function public.portal_set_client_active(target uuid, enabled boolean) returns void
language plpgsql security definer set search_path = ''
as $$ begin
 if not public.portal_is_admin() then raise exception 'Acesso negado' using errcode='42501'; end if;
 update public.access_profiles set active=enabled where user_id=target and role='client';
 if not found then raise exception 'Cliente não localizado'; end if;
end $$;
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
create policy publication_admin_read on public.client_publications for select to authenticated using ((select public.portal_is_admin()));
create policy publication_admin_insert on public.client_publications for insert to authenticated with check ((select public.portal_is_admin()) and exists(select 1 from public.access_profiles p where p.user_id=client_id and p.role='client'));
create policy publication_admin_update on public.client_publications for update to authenticated using ((select public.portal_is_admin())) with check ((select public.portal_is_admin()) and exists(select 1 from public.access_profiles p where p.user_id=client_id and p.role='client'));
create policy publication_admin_delete on public.client_publications for delete to authenticated using ((select public.portal_is_admin()));
create policy publication_client_read on public.client_publications for select to authenticated using (visibility='published' and client_id=(select auth.uid()) and (select public.portal_is_client()));
create function public.portal_touch_publication() returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=now(); return new; end $$;
create trigger publication_touch before update on public.client_publications for each row execute function public.portal_touch_publication();
commit;
-- Criar perfis e usuários apenas por administração confiável. Cadastro público desativado.
-- AAL2 exigido para ler ou alterar publicações. Nenhuma chave secreta no site.
-- Antes do uso: testar MFA, autorização cruzada, revogação, dados internos, backups e recuperação.
