ACADEMIA TÁTICA DE COMBATE — CONTROLE FINANCEIRO
================================================

O que já está incluído
- Login de administrador.
- Cadastro e edição de alunos.
- Modalidades, faixa, telefone, valor mensal e dia de vencimento.
- Dia de vencimento configurável entre 1 e 31; a lista financeira pode ser filtrada por mês.
- Lançamento de receitas, despesas e cobranças pendentes.
- Painel com receitas, despesas, saldo e cobranças atrasadas.
- Baixa de cobrança pendente como recebida.
- Layout responsivo e estrutura PWA para instalação no celular.
- Função de servidor preparada para avisar somente o administrador por e-mail.
- Não há módulo de relatórios, conforme solicitado.

IMPORTANTE: o e-mail automático exige configuração externa.
O GitHub Pages sozinho não executa tarefas agendadas nem guarda segredos.

1) CRIAR O BANCO ONLINE
- Crie um projeto em https://supabase.com
- No painel, abra SQL Editor.
- Execute o conteúdo de supabase/schema.sql.
- Em Authentication > Users, crie seu usuário administrador (e-mail e senha).
- Em Project Settings > API, copie Project URL e anon/public key.
- Cole esses dois valores em config.js.
- Não use a service_role key em config.js.
- Se o banco já foi criado, execute também supabase/atualizacao-vencimento.sql para liberar os dias 29, 30 e 31.

2) PUBLICAR NO GITHUB PAGES
- Envie todos os arquivos desta pasta para a raiz de um repositório GitHub.
- Abra Settings > Pages.
- Em Build and deployment, escolha Deploy from a branch.
- Selecione a branch main e a pasta /(root), depois Save.
- Aguarde a publicação e abra o endereço fornecido pelo GitHub Pages.
- Para testar localmente, não abra index.html por file://; publique ou use um servidor local.

3) CONFIGURAR AVISOS POR E-MAIL
Esta implementação usa o serviço de envio Resend.
- Configure o Resend: crie uma conta em https://resend.com. Em Domains, adicione um domínio que você controla, copie os registros DNS exibidos pelo Resend e adicione-os no site onde administra esse domínio. Aguarde o status do domínio ficar Verified. O Resend exige domínio verificado para envio em produção.
- Crie a chave de envio: em API Keys, crie uma chave com permissão de envio de e-mails (Sending access). Copie-a; ela será usada somente como secret no Supabase. Não a coloque no config.js nem a envie por mensagem.
- Escolha o remetente: use um endereço do domínio verificado, por exemplo `Academia Tática de Combate <avisos@seudominio.com>`.
- Cadastre os secrets da função: no Supabase, abra Edge Functions > Secrets e adicione:
  RESEND_API_KEY = a chave criada no Resend
  RESEND_FROM = o remetente do domínio verificado
  ADMIN_EMAIL = o mesmo endereço usado para entrar no app
  Não crie SUPABASE_URL nem SUPABASE_SERVICE_ROLE_KEY: o Supabase disponibiliza essas variáveis automaticamente para a Edge Function.
- Publique a função (Windows/PowerShell): abra o terminal na pasta deste projeto e rode:
  npx supabase login
  npx supabase link --project-ref SEU_PROJECT_REF
  npx supabase functions deploy daily-email-alert
  O PROJECT_REF é a parte antes de .supabase.co na URL do projeto, por exemplo abcdefgh em https://abcdefgh.supabase.co.
- Agende o envio diário: no Supabase, abra Database > Extensions e habilite pg_cron e pg_net. Abra Database > Vault e crie dois secrets:
  `project_url` = `https://SEU_PROJECT_REF.supabase.co`
  `service_role_key` = chave `service_role` de Project Settings > API Keys
  Use a tela do Vault para inserir a chave; não a cole no SQL Editor. Depois, abra SQL Editor e execute o SQL abaixo. Ele agenda o envio diariamente às 08:00 no horário de Brasília (11:00 UTC).

  ```sql
  select cron.schedule(
    'daily-email-alert',
    '0 11 * * *',
    $$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url')
        || '/functions/v1/daily-email-alert',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'apikey', (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key'),
        'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'service_role_key')
      ),
      body := '{}'::jsonb
    );
    $$
  );
  ```

- Teste e acompanhe: no painel, abra Edge Functions > daily-email-alert e consulte os logs após executar um teste ou aguardar o horário agendado. O e-mail só é enviado quando há cobranças vencidas. Confira também Spam/Lixo eletrônico na primeira execução.
- Destinatário: ADMIN_EMAIL é o único destinatário; nenhum e-mail será enviado aos alunos.
- Remova o WhatsApp antigo: exclua primeiro o agendamento antigo em Database > Cron Jobs. Depois, no terminal vinculado ao projeto, rode `npx supabase functions delete daily-whatsapp-alert`. Apague também os secrets WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID e ADMIN_WHATSAPP.
- Nunca compartilhe nem publique a chave Resend ou a chave service_role. A chave service_role ignora as regras de acesso do banco; mantenha-a somente no Supabase/Vault.

4) COMO USAR
- Entre com o usuário administrador.
- Cadastre seus alunos.
- Para mensalidades ainda não pagas, registre uma movimentação do tipo "Cobrança pendente", vinculando o aluno e
 informando o vencimento.
- Quando pagar, clique em "Dar baixa" no painel ou "Recebido" na lista financeira.
- Registre compras e demais custos como "Despesa / compra".
- Registre taxas de faixa/exame como categoria "Graduação".
- Use "Excluir" nas listas para remover um aluno ou uma movimentação; a ação pede confirmação. Excluir um aluno
 mantém o histórico financeiro, mas remove o vínculo com ele.

OBSERVAÇÕES
- O app não gera mensalidades automaticamente ainda: registre cada cobrança pendente por aluno e competência.
- A baixa altera a cobrança pendente para recebida e mantém a data original no histórico.
- A função diária consulta pendências vencidas de todos os registros no banco. Para uso com mais de um administrador/academia, é necessário separar a consulta por academia/tenant antes de ativar.
- Mantenha o projeto Supabase e a conta Resend protegidos. Nunca compartilhe chaves.
- A interface usa Bootstrap por CDN; é necessário internet para carregar o Bootstrap na primeira visita.
