# Acesso unificado e publicações restritas
Estado: login desativado em config.js. Nenhum dado real e nenhuma credencial no repositório público.
- Implantar schema.sql em projeto Supabase dedicado e vazio, após revisão. Esquema anterior era apenas proposta; se já tiver sido aplicado, preparar migração específica.
- Configurar autenticação, desabilitar cadastro público, criar usuários pelo console administrativo confiável, associar UUID e papel na tabela access_profiles. Configurar TOTP verificado para cada conta por fluxo de onboarding seguro (a interface atual apenas confirma fatores já cadastrados).
- A API exige AAL2 para publicações. RLS permite à administração autorizada gerenciar publicações e ao cliente ativo ler somente as próprias publicações publicadas. Anotações internas não podem ser publicadas. A alteração de acesso por RPC só alcança contas de clientes.
- Configurar URL do projeto e chave pública sb_publishable_ em config.js. Não inserir service_role ou senha. Manter enabled:false até revisão de segurança e testes reais.
- Testes obrigatórios: anonimato; AAL1; cliente A tentando acessar registro de B, rascunhos e registros internos; tentativa de INSERT/UPDATE/DELETE por cliente; alteração de papel; revogação com sessão ativa; leitura e CRUD administrativo; confirmação de destinatário; MFA, recuperação de senha, expiração, auditoria e backups. Revisar LGPD e sigilo.
- Não enviar anexos nesta versão. Armazenamento privado de PDFs, notificações por e-mail, provisionamento de contas pelo painel e integração com os módulos originais ainda pendentes. A central HTML original permanece fora do repositório público. A PR #17 contém a proposta de checklists privados.
- Dados de exemplo somente durante os testes. Não usar dados reais antes de aprovação e validação em navegador e banco.
Referência: https://supabase.com/docs/guides/database/postgres/row-level-security
