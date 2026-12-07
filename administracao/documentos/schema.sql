-- Executar somente em projeto dedicado e após revisão. Nenhuma conta é criada por esta migração.
begin;
create table public.document_admin_users (
 user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.document_admin_users enable row level security;
revoke all on public.document_admin_users from public, anon, authenticated;
grant select on public.document_admin_users to authenticated;
create policy admin_self_read on public.document_admin_users for select to authenticated using ((select auth.uid()) = user_id);

create table public.document_checklists (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 client_label text not null check (char_length(client_label) between 1 and 120),
 reference text not null default '' check (char_length(reference) <= 120),
 kind text not null check (char_length(kind) between 1 and 120),
 items jsonb not null default '[]'::jsonb check (jsonb_typeof(items)='array' and jsonb_array_length(items)<=200),
 notes text not null default '' check (char_length(notes)<=2000),
 created_at timestamptz not null default now()
);
alter table public.document_checklists enable row level security;
revoke all on public.document_checklists from public, anon, authenticated;
grant select, insert, update, delete on public.document_checklists to authenticated;
create policy docs_read on public.document_checklists for select to authenticated using (owner_id=(select auth.uid()) and exists(select 1 from public.document_admin_users a where a.user_id=(select auth.uid())));
create policy docs_insert on public.document_checklists for insert to authenticated with check (owner_id=(select auth.uid()) and exists(select 1 from public.document_admin_users a where a.user_id=(select auth.uid())));
create policy docs_update on public.document_checklists for update to authenticated using (owner_id=(select auth.uid()) and exists(select 1 from public.document_admin_users a where a.user_id=(select auth.uid()))) with check (owner_id=(select auth.uid()) and exists(select 1 from public.document_admin_users a where a.user_id=(select auth.uid())));
create policy docs_delete on public.document_checklists for delete to authenticated using (owner_id=(select auth.uid()) and exists(select 1 from public.document_admin_users a where a.user_id=(select auth.uid())));
commit;
-- Após criar e verificar a conta da titular, inserir exclusivamente o UUID dela em document_admin_users via SQL Editor.
-- Nunca conceder INSERT/UPDATE nesta tabela a anon/authenticated.
