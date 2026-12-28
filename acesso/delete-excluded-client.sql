create function public.portal_delete_excluded_client(target uuid)
returns boolean language plpgsql security definer set search_path = ''
as $fn$
begin
  if not portal_private.portal_is_admin() then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;

  perform 1 from public.access_profiles
    where user_id = target and role = 'client' and active = false and excluded_at is not null
    for update;
  if not found then
    return false;
  end if;

  if exists (select 1 from storage.objects where owner_id = target::text or owner = target) then
    raise exception 'A conta possui arquivos no armazenamento do portal. Transfira a titularidade dos arquivos antes de excluir.' using errcode = 'P0001';
  end if;

  perform 1 from public.portal_cases where client_id = target for update;
  delete from public.portal_case_updates u using public.portal_cases c
    where u.case_id = c.id and c.client_id = target;
  delete from public.portal_cases where client_id = target;
  delete from auth.users where id = target;
  if not found then
    raise exception 'Conta de autenticação não encontrada';
  end if;
  return true;
end
$fn$;
revoke all on function public.portal_delete_excluded_client(uuid) from public, anon, authenticated;
grant execute on function public.portal_delete_excluded_client(uuid) to authenticated;
