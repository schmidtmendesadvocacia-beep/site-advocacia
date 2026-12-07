# Central administrativa de documentos
Estado: código em preparação, login DESATIVADO em config.js.
1. Criar projeto Supabase dedicado, verificar condições de tratamento de dados, região, backups e contrato.
2. Aplicar schema.sql via SQL Editor. Criar conta da titular em Authentication > Users, confirmar endereço e inserir seu UUID exclusivamente na tabela document_admin_users. Desabilitar cadastro público.
3. Configurar URL HTTPS e chave sb_publishable_ em config.js. Nunca usar service_role, sb_secret_ ou credenciais no GitHub. Manter enabled:false até concluir testes.
4. Antes do uso real: testar API anônima, conta autenticada sem autorização, conta de terceiro, revogação e operações CRUD da titular; verificar políticas RLS, expiração, MFA (implementar fluxo e exigir AAL2 antes de dados reais), proteção contra abuso, revisão de segurança e proteção de dados. Testar em navegador com registros fictícios. Ativar somente após revisão.
5. Esta versão organiza listas e anotações. Não recebe anexos. Para documentos digitais, configurar bucket privado com políticas por titular e controles de tamanho/tipo; revisar proteção e retenção antes de habilitar.
6. Não adicionar link ao menu público ou sitemap; noindex não é medida de segurança. O código do login é público; a autorização deve ocorrer no servidor.
Fontes: https://supabase.com/docs/guides/database/postgres/row-level-security ; https://supabase.com/docs/guides/security/production-checklist
