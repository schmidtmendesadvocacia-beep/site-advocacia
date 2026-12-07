begin;
alter table public.client_publications drop constraint client_publications_category_check;
alter table public.client_publications add constraint client_publications_category_check check(category in ('Andamento processual','Documento','Solicitação de documentos','Audiência ou reunião','Honorários e pagamentos','Contrato','Comunicado','Anotação interna','Procuração'));
alter table public.client_publications add constraint client_publications_allowed_publication check(visibility <> 'published' or category in ('Contrato','Procuração','Solicitação de documentos'));
alter policy publication_client_read on public.client_publications using (visibility='published' and category in ('Contrato','Procuração','Solicitação de documentos') and client_id=(select auth.uid()) and (select portal_private.portal_is_client()));
commit;