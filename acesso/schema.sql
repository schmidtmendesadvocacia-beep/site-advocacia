-- Proposta de migração, NÃO aplicada. Usar somente em projeto dedicado.
begin;
create table public.access_profiles(user_id uuid primary key references auth.users(id) on delete cascade,role text not null check(role in ('admin','client')),display_name text not null check(length(display_name) between 1 and 150));
alter table public.access_profiles enable row level security;
revoke all on public.access_profiles from public,anon,authenticated;
grant select on public.access_profiles to authenticated;
create policy own_profile on public.access_profiles for select to authenticated using(user_id=(select auth.uid()));
create table public.client_case_updates(id uuid primary key default gen_random_uuid(),client_id uuid not null references public.access_profiles(user_id) on delete cascade,label text not null,status text not null,public_update text not null default '',updated_at timestamptz not null default now());
alter table public.client_case_updates enable row level security;
revoke all on public.client_case_updates from public,anon,authenticated;
grant select on public.client_case_updates to authenticated;
create policy client_own_updates on public.client_case_updates for select to authenticated using(client_id=(select auth.uid()) and exists(select 1 from public.access_profiles p where p.user_id=(select auth.uid()) and p.role='client'));
commit;
-- Sem INSERT/UPDATE/DELETE pelo browser nesta versão; criação e publicação de atualizações somente por backend administrativo futuro.
-- Antes de habilitar: impor MFA (AAL2), desabilitar cadastro aberto, testar segregação, revogação, recuperação de senha e logs.
