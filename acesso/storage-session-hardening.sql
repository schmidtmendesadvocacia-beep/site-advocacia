begin;
create or replace function portal_private.portal_session_is_live()
returns boolean language sql stable security definer set search_path=''
as $fn$ select coalesce((select auth.jwt()->>'aal'),'')='aal2'
and exists(select 1 from auth.sessions s
 where s.user_id=(select auth.uid())
 and s.id::text=(select auth.jwt()->>'session_id')
 and (s.not_after is null or s.not_after>now())) $fn$;
revoke all on function portal_private.portal_session_is_live() from public,anon,authenticated;
grant execute on function portal_private.portal_session_is_live() to authenticated;
create or replace function portal_private.portal_is_admin()
returns boolean language sql stable security definer set search_path=''
as $fn$ select portal_private.portal_session_is_live()
and exists(select 1 from public.access_profiles p where p.user_id=(select auth.uid()) and p.role='admin' and p.active) $fn$;
create or replace function portal_private.portal_is_client()
returns boolean language sql stable security definer set search_path=''
as $fn$ select portal_private.portal_session_is_live()
and exists(select 1 from public.access_profiles p where p.user_id=(select auth.uid()) and p.role='client' and p.active) $fn$;
alter policy profile_self on public.access_profiles using (user_id=(select auth.uid()) and active and (select portal_private.portal_session_is_live()));
create policy office_documents_pilot_read on storage.objects for select to authenticated
using (bucket_id='documentos-privados' and name ~ '^homologacao/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]pdf$' and (select portal_private.portal_is_admin()));
create policy office_documents_pilot_insert on storage.objects for insert to authenticated
with check (bucket_id='documentos-privados' and name ~ '^homologacao/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]pdf$' and (select portal_private.portal_is_admin()));
commit;