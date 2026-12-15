# Importação do projeto Lovable

- Projeto de origem: Racha do Amanhecer
- ID do projeto: c1183b58-100c-4fdb-9262-23eabacac1be
- Commit de origem: b184091aa89560cbaac7e9a6e48f91e4a7ad7713
- Data do snapshot: 2026-12-15
- Branch de destino: import/lovable-snapshot-2026-12-15

## Segurança e escopo

Este snapshot foi copiado do repositório interno do projeto Lovable. Os 127 arquivos não binários (exceto .env) foram transferidos. O arquivo .env foi deliberadamente excluído e .gitignore foi ajustado para ignorar arquivos de ambiente. O binário public/favicon.png não foi transferido pela ferramenta de leitura de texto e precisa ser adicionado separadamente. Não incluir chaves de serviço, tokens, credenciais ou segredos no Git.

Arquivos binários e ativos gerenciados fora do repositório Git do projeto Lovable podem exigir exportação separada. A importação deve ser validada comparando a lista completa de arquivos da origem com a árvore desta branch.

## Banco de dados

As migrações Drizzle 0000 a 0003 e o schema.ts foram copiados para referência. Elas ainda NÃO foram aplicadas ao projeto Supabase independente. Antes de aplicar, revisar SQL, políticas RLS, funções, buckets e dependências de autenticação.

## Autenticação e Lovable Cloud

O código de origem contém integração com @lovable.dev/cloud-auth-js e armazenamento de sessão de preview do Lovable. A simples troca de URL/chave Supabase não conclui a migração. A autenticação deverá ser adaptada e testada com Supabase Auth independente.

## Próximas etapas

1. Adicionar o arquivo binário public/favicon.png e conferir o logo/ativos gerenciados pelo Lovable.
2. Instalar dependências e executar lint, testes e build.
3. Revisar variáveis de ambiente e remover dependências exclusivas do Lovable.
4. Preparar o schema e políticas RLS no Supabase independente, após revisão.
5. Testar login, cadastro de jogadores, pagamentos, partidas, rankings e permissões de administrador.
6. Só então planejar a publicação e a transição.

O projeto original do Lovable e o banco Supabase independente não foram modificados por esta importação.