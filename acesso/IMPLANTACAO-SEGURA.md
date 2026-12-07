# Implantação segura do portal — checklist de produção
Estado: preparação; nenhum dado real autorizado. Manter enabled:false em acesso/config.js.

## 1. Conta e projeto
- Titular cria/conecta conta Supabase, ativa MFA também na conta de administração da plataforma.
- Criar projeto de homologação isolado e projeto de produção dedicado. Região São Paulo se disponível e após verificar contrato, suboperadores, backups, suporte e transferências internacionais. Não contratar plano pago sem autorização.
- Verificar DPA, acesso de suporte, retenção, restauração e transferência internacional. Documentar decisões e responsabilidades.
- Não expor senha, chave sb_secret_, service_role, backup, dados reais ou arquivo original da central no GitHub.

## 2. Auth e infraestrutura
- Desabilitar cadastro público e login anônimo; contas criadas por convite autorizado.
- Exigir e-mail confirmado, senha forte (preferir 16+ caracteres aleatórios), proteção contra senhas vazadas se suportada, limites de tentativas e MFA TOTP.
- Definir JWT de curta duração (proposta 10 minutos, validar com MFA e UX); o cliente atual não renova sessões. Verificar revogação, recuperação segura de senha e recuperação de MFA. O logout local não garante revogação instantânea de JWT já emitido; RLS deve checar estado ativo em cada requisição.
- Configurar SMTP confiável, remetente institucional, SPF/DKIM/DMARC e URLs autorizadas estritamente HTTPS. Não incluir conteúdo processual nos e-mails.
- Restringir rede/SSL quando suportado. Ativar backups privados e testar restauração. Definir período de retenção por finalidade e obrigações legais. Não usar dados reais para testes.
- Revisar hospedagem e cabeçalhos de segurança no servidor (CSP, HSTS, anti-framing, cache privado); GitHub Pages tem limitações. Não incluir pixels, analytics ou scripts de terceiros na área restrita.

## 3. Banco e acesso
- Aplicar schema.sql apenas em homologação dedicada após revisão. Se houver schema antigo, preparar migração.
- RLS em todas as tabelas públicas; exigir MFA AAL2, perfis ativos, isolamento por cliente; tabela de auditoria em schema privado. Logs de mutações são metadados, não conteúdo.
- Criar três contas fictícias, executar security-tests.sql com UUIDs corretos. Registrar resultado real; teste SQL não substitui testes HTTP, navegador, MFA e pentest.
- Validar administração e cliente em celulares e desktop; testar revogação, URLs manipuladas, tentativa de elevar privilégios, injeção, rascunhos, notas internas, recuperação, restauração, rate limits, conteúdo de logs.
- Auditoria de leituras, acessos, downloads e alertas ainda depende da implementação de backend apropriado. Não afirmar que esses eventos estão auditados.
- Arquivos: manter upload/descarregamento desabilitados até configurar bucket privado, políticas RLS, validação e quarentena, links efêmeros ou download autorizado, limites, malware e testes de revogação.
- A central local original ainda precisa de migração seletiva, sem copiar registros privados para GitHub. Não usar localStorage como controle de acesso.

## 4. Governança
- Revisar os modelos de documentação LGPD, definir canal de direitos, responsável, registro de operações, bases legais, minimização, fornecedores, prazos de retenção, procedimento de incidentes.
- Validar enquadramento de pequeno porte e risco; não assumir dispensa de obrigações.
- Testar recuperação e resposta a incidentes; revisar segurança por profissional independente antes de entrada em produção.
- Registrar aprovação expressa da titular e resultado dos testes. Ativar somente quando os itens bloqueadores forem concluídos.

Fontes: https://supabase.com/docs/guides/security/production-checklist ; https://www.gov.br/anpd/pt-br/assuntos/noticias/anpd-publica-guia-de-seguranca-para-agentes-de-tratamento-de-pequeno-porte ; https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm
