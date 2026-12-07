-- TESTE DE INTEGRAÇÃO: executar somente em projeto de homologação descartável.
-- Crie três contas fictícias no Auth e cadastre os três perfis ativos no schema.sql.
-- Substitua os UUIDs zerados pelos UUIDs respectivos. Não use clientes reais.
begin;
select set_config('portal.test.admin','00000000-0000-0000-0000-000000000000',true);
select set_config('portal.test.a','00000000-0000-0000-0000-000000000000',true);
select set_config('portal.test.b','00000000-0000-0000-0000-000000000000',true);
do $$
declare a uuid:=current_setting('portal.test.a')::uuid;
b uuid:=current_setting('portal.test.b')::uuid;
adm uuid:=current_setting('portal.test.admin')::uuid;
begin
 if a=b or a=adm or b=adm then raise exception 'Configure três UUIDs fictícios distintos'; end if;
 if not exists(select 1 from public.access_profiles where user_id=adm and role='admin' and active)
 or not exists(select 1 from public.access_profiles where user_id=a and role='client' and active)
 or not exists(select 1 from public.access_profiles where user_id=b and role='client' and active)
 then raise exception 'Perfis de teste inválidos'; end if;
 if exists(select 1 from public.client_publications) then raise exception 'Use projeto vazio de homologação'; end if;
 insert into public.client_publications(client_id,category,title,body,visibility) values
 (a,'Comunicado','TESTE A','Registro fictício A','published'),
 (a,'Comunicado','TESTE RASCUNHO','Registro fictício','draft'),
 (a,'Anotação interna','TESTE INTERNO','Registro fictício','internal'),
 (b,'Comunicado','TESTE B','Registro fictício B','published');
end $$;

-- Acesso anônimo: deve falhar.
set local role anon;
do $$ begin
 begin perform 1 from public.client_publications; raise exception 'FALHA: acesso anônimo'; exception when insufficient_privilege then null; end;
end $$;
reset role;
-- AAL1: nenhuma publicação, nem perfil.
select set_config('request.jwt.claims',json_build_object('sub',current_setting('portal.test.a'),'role','authenticated','aal','aal1')::text,true);
set local role authenticated;
do $$ begin
 if exists(select 1 from public.client_publications) or exists(select 1 from public.access_profiles) then raise exception 'FALHA: acesso sem MFA'; end if;
end $$;
reset role;
-- Cliente A: só publicação A.
select set_config('request.jwt.claims',json_build_object('sub',current_setting('portal.test.a'),'role','authenticated','aal','aal2')::text,true);
set local role authenticated;
do $$ declare n int; begin
 select count(*) into n from public.client_publications;
 if n<>1 or not exists(select 1 from public.client_publications where title='TESTE A') then raise exception 'FALHA: isolamento do cliente A'; end if;
 begin
 insert into public.client_publications(client_id,category,title,body,visibility) values(current_setting('portal.test.a')::uuid,'Comunicado','INDEVIDO','Teste','published');
 raise exception 'FALHA: cliente publicou';
 exception when insufficient_privilege then null; end;
 update public.client_publications set title='INDEVIDO'; get diagnostics n=row_count;
 if n<>0 then raise exception 'FALHA: cliente editou'; end if;
 delete from public.client_publications; get diagnostics n=row_count;
 if n<>0 then raise exception 'FALHA: cliente excluiu'; end if;
 begin update public.access_profiles set role='admin'; raise exception 'FALHA: alteração de papel'; exception when insufficient_privilege then null; end;
 begin perform public.portal_set_client_active(current_setting('portal.test.b')::uuid,false); raise exception 'FALHA: bloqueio indevido'; exception when insufficient_privilege then null; end;
 begin perform 1 from portal_private.audit_events; raise exception 'FALHA: cliente leu auditoria'; exception when insufficient_privilege then null; end;
end $$;
reset role;
-- Cliente B: só publicação B.
select set_config('request.jwt.claims',json_build_object('sub',current_setting('portal.test.b'),'role','authenticated','aal','aal2')::text,true);
set local role authenticated;
do $$ begin
 if (select count(*) from public.client_publications)<>1 or not exists(select 1 from public.client_publications where title='TESTE B') then raise exception 'FALHA: isolamento do cliente B'; end if;
end $$;
reset role;
-- Administradora com MFA: pode gerir; não pode publicar anotação interna.
select set_config('request.jwt.claims',json_build_object('sub',current_setting('portal.test.admin'),'role','authenticated','aal','aal2')::text,true);
set local role authenticated;
do $$ declare n int; begin
 if (select count(*) from public.client_publications)<>4 then raise exception 'FALHA: perfil administrativo'; end if;
 begin update public.client_publications set visibility='published' where title='TESTE INTERNO'; raise exception 'FALHA: publicou anotação interna'; exception when check_violation then null; end;
 begin update public.client_publications set client_id=current_setting('portal.test.b')::uuid where title='TESTE A'; raise exception 'FALHA: alteração de destinatário'; exception when check_violation then null; end;
 update public.client_publications set visibility='draft' where title='TESTE A'; get diagnostics n=row_count;
 if n<>1 then raise exception 'FALHA: retirada administrativa'; end if;
 perform public.portal_set_client_active(current_setting('portal.test.b')::uuid,false);
end $$;
reset role;
-- Revogação com claims ainda válidas: sem leitura.
select set_config('request.jwt.claims',json_build_object('sub',current_setting('portal.test.b'),'role','authenticated','aal','aal2')::text,true);
set local role authenticated;
do $$ begin
 if exists(select 1 from public.client_publications) or exists(select 1 from public.access_profiles) then raise exception 'FALHA: revogação'; end if;
end $$;
reset role;
-- Auditoria deve registrar mutações, não conteúdo dos registros.
do $$ begin
 if not exists(select 1 from portal_private.audit_events where action='profile_update' and actor_id=current_setting('portal.test.admin')::uuid and target_id=current_setting('portal.test.b')::uuid) then raise exception 'FALHA: auditoria de bloqueio'; end if;
 if not exists(select 1 from portal_private.audit_events where action='publication_update' and old_visibility='published' and new_visibility='draft') then raise exception 'FALHA: auditoria de retirada'; end if;
end $$;
rollback;
-- Testa autorização em SQL, não autenticação, MFA real, HTTP, armazenamento ou interface.
