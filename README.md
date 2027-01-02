ACADEMIA TÁTICA DE COMBATE — CONTROLE FINANCEIRO
================================================

O que já está incluído
- Login de administrador.
- Cadastro e edição de alunos.
- Modalidades, faixa, telefone, valor mensal e dia de vencimento.
- Dia de vencimento configurável entre 1 e 31; a lista financeira pode ser filtrada por mês.
- Cobranças mensais pendentes geradas automaticamente para alunos ativos com mensalidade cadastrada.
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
- Para cobranças mensais automáticas em um banco existente, execute supabase/atualizacao-mensalidades-automaticas.sql no SQL Editor do Supabase.

2) PUBLICAR NO GITHUB PAGES
- Envie todos os arquivos desta pasta para a raiz de um repositório GitHub.
- Abra Settings > Pages.
- Em Build and deployment, escolha Deploy from a branch.
- Selecione a branch main e a pasta /(root), depois Save.
- Aguarde a publicação e abra o endereço fornecido pelo GitHub Pages.
- Para testar localmente, não abra index.html por file://; publique ou use um servidor local.

3) COMO USAR
- Entre com o usuário administrador.
- Cadastre seus alunos.
- A mensalidade do aluno ativo é lançada automaticamente como cobrança pendente no mês atual, usando o valor e o dia de vencimento do cadastro. Se já houver uma cobrança ou pagamento de mensalidade para aquele aluno no mês, o app não cria outra.
- Quando pagar, clique em "Dar baixa" no painel ou "Recebido" na lista financeira.
- Registre compras e demais custos como "Despesa / compra".
- Registre taxas de faixa/exame como categoria "Graduação".
- Use "Excluir" nas listas para remover um aluno ou uma movimentação; a ação pede confirmação. Excluir um aluno
 mantém o histórico financeiro, mas remove o vínculo com ele.

OBSERVAÇÕES
- A geração automática começa no mês atual; meses anteriores não são lançados retroativamente. O app precisa ser aberto para gerar a cobrança do mês.
- A baixa altera a cobrança pendente para recebida e mantém a data original no histórico.
- A função diária consulta pendências vencidas de todos os registros no banco. Para uso com mais de um administrador/academia, é necessário separar a consulta por academia/tenant antes de ativar.
- Mantenha o projeto Supabase e a conta Resend protegidos. Nunca compartilhe chaves.
- A interface usa Bootstrap por CDN; é necessário internet para carregar o Bootstrap na primeira visita.
