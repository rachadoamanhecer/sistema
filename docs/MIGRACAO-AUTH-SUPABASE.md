# Plano de migração da autenticação para Supabase Auth

## Objetivo

Desacoplar o sistema Racha do Amanhecer do Lovable Cloud e usar o projeto Supabase independente `suydunqzdmtagnsovyyy` (região `sa-east-1`), sem alterar o projeto original do Lovable.

## Diagnóstico do código atual

- `src/integrations/lovable/index.ts` usa `@lovable.dev/cloud-auth-js` e cria a sessão no Supabase a partir dos tokens do Lovable.
- `src/routes/auth.tsx` oferece login Google e login Lovable; ambos passam pelo serviço de autenticação do Lovable.
- `src/integrations/supabase/client.ts` usa `@supabase/supabase-js` com armazenamento local/broker do preview.
- `src/integrations/supabase/auth-attacher.ts` envia o access token como Bearer para server functions.
- `src/integrations/supabase/auth-middleware.ts` valida o Bearer token com `auth.getClaims()`.
- `src/hooks/use-auth.ts` e `src/routes/_authenticated/route.tsx` chamam `registrar_acesso()`; a função atual promove automaticamente a primeira conta a administradora.
- `src/integrations/supabase/client.server.ts` contém um cliente com service-role. Ele deve permanecer exclusivamente no servidor e ser usado apenas quando indispensável.
- `src/lib/racha.server.ts` executa leituras públicas usando a chave publicável e depende das políticas/RLS e das views existentes.

## Arquitetura proposta

1. Usar `@supabase/ssr` para criar um cliente de navegador e um cliente de servidor por requisição, com cookies PKCE.
2. Usar Supabase Auth diretamente para login Google, com `signInWithOAuth({ provider: 'google' })`.
3. Criar rota de callback que troca o código OAuth por sessão usando `exchangeCodeForSession`.
4. Validar a identidade no servidor com `getClaims()`/ `getUser()`, sem confiar em dados editáveis de `user_metadata` para autorização.
5. Atualizar o middleware das server functions para ler e validar a sessão do cookie; não aceitar IDs de usuário enviados pelo navegador como prova de identidade.
6. Preservar as verificações de autorização no banco (RLS e funções), independentemente dos controles visuais nas rotas.
7. Remover a dependência do broker de autenticação do preview Lovable e o botão de login Lovable após a migração estar validada.

## Bloqueio de segurança: primeiro administrador

A função atual `registrar_acesso()` concede papel de administrador à primeira conta que fizer login. Isso é inseguro em um sistema recém-migrado se o cadastro público estiver aberto.

Antes de liberar autenticação pública:
- criar o primeiro usuário administrador por procedimento controlado;
- atribuir a role `admin` manualmente/por operação administrativa confiável;
- alterar `registrar_acesso()` para apenas registrar perfil e retornar a role existente, sem autoelevação;
- garantir que o cadastro público não possa criar ou alterar `user_roles` nem `perfis.nivel_acesso`.

Não executar essa mudança até revisar a migração SQL completa e definir o procedimento de bootstrap do administrador.

## Configuração externa necessária

- No painel Supabase, habilitar Google em Authentication > Sign In / Providers e cadastrar as credenciais OAuth do Google.
- Configurar as URLs de retorno autorizadas do Supabase e do Google para o domínio de produção e para o ambiente de desenvolvimento que será usado.
- Configurar as variáveis de ambiente no host de deploy:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLISHABLE_KEY`
  - `SUPABASE_URL` (servidor, se o código mantiver essa variável)
  - `SUPABASE_PUBLISHABLE_KEY` (servidor, se o código mantiver essa variável)
  - `SUPABASE_SERVICE_ROLE_KEY` somente se houver operações server-side que realmente precisem de bypass de RLS; nunca expor ao navegador.
- Não salvar valores secretos no GitHub. O repositório deve conter apenas placeholders em um eventual `.env.example`.

## Verificações antes da liberação

- Testar login Google, callback, refresh, logout e persistência de sessão após recarregar.
- Testar usuário comum e administrador em rotas e server functions.
- Confirmar que a primeira conta comum não recebe privilégios administrativos.
- Confirmar RLS de jogadores, contatos/WhatsApp, pagamentos, partidas, estatísticas e Storage.
- Executar build, lint e testes em ambiente local/CI.
- Aplicar as migrações somente após revisão; o banco independente permanece sem tabelas até essa aprovação.

## Estado

Este documento registra o plano técnico. Nenhuma migração SQL foi aplicada ao projeto Supabase independente e nenhuma alteração foi feita no projeto original do Lovable.


## Achados adicionais na revisão das migrações SQL

A leitura das migrações `0000` a `0003` encontrou pontos que precisam ser corrigidos ou decididos antes de aplicar qualquer SQL no projeto novo:

1. **Bootstrap do administrador:** `registrar_acesso()` promove automaticamente a primeira conta autenticada. A migração final deve retirar essa autoelevação e o primeiro admin deve ser atribuído por procedimento controlado.
2. **Abertura do período financeiro:** `abrir_periodo_financeiro()` é `SECURITY DEFINER` e tem `EXECUTE` concedido a `authenticated`, mas o corpo da função não verifica se o chamador é administrador. Como ignora RLS, um usuário comum pode chamar a função e criar as dez parcelas do ano para todos os jogadores. Corrigir com verificação explícita de admin no corpo e manter o menor conjunto de permissões possível.
3. **Telefone/WhatsApp:** as políticas de `jogadores_contatos` permitem inserir, alterar e excluir somente ao admin. Isso precisa ser confrontado com o fluxo de cadastro próprio: se o jogador informa o próprio telefone no cadastro, a operação precisa ser autorizada com vínculo seguro ao próprio jogador, sem permitir que ele altere contatos de terceiros.
4. **Funções privilegiadas:** revisar todas as funções `SECURITY DEFINER`, seus `search_path`, proprietário, grants e validação de identidade. Manter funções de gatilho sem execução direta por usuários quando isso for suficiente.
5. **Views e dados privados:** as views de estatísticas usam `security_invoker = on`, o que é positivo para respeitar RLS. Ainda assim, verificar os grants e as políticas após aplicar o schema, sobretudo para dados privados de contato e pagamentos.
6. **Storage:** as políticas de `storage.objects` definem leitura ampla para fotos e escrita por admin ou pelo usuário na própria pasta. Confirmar a criação/configuração do bucket `fotos-jogadores`, sua visibilidade real e se os caminhos gerados pelo frontend sempre começam pelo UID correto.

Esses achados são uma revisão estática do SQL, não uma auditoria formal. Nenhuma dessas migrações foi aplicada no Supabase independente.


## Revisão aprofundada do código de autenticação (snapshot importado)

Arquivos conferidos diretamente no snapshot:
- `src/integrations/lovable/index.ts`
- `src/integrations/supabase/client.ts`
- `src/integrations/supabase/client.server.ts`
- `src/integrations/supabase/auth-attacher.ts`
- `src/integrations/supabase/auth-middleware.ts`
- `src/integrations/supabase/previewAuthStorage.ts`
- `src/routes/auth.tsx`
- `src/hooks/use-auth.ts`
- `src/routes/_authenticated/route.tsx`
- `src/start.ts`
- `src/server.ts`
- `package.json`

### O que o código faz hoje

- A tela `/auth` chama `lovable.auth.signInWithOAuth` tanto para Google quanto para Lovable. O login Google também passa pelo serviço de autenticação Lovable.
- `use-auth.ts` e a rota protegida `/_authenticated` chamam `registrar_acesso()`; assim, a regra de primeira conta admin está no caminho normal de login, não apenas na tela de autenticação.
- `start.ts` registra `attachSupabaseAuth` como middleware global de funções. Ele obtém a sessão do navegador e injeta um Bearer token nos pedidos de server functions.
- `auth-middleware.ts` espera o cabeçalho Authorization e valida o JWT com `getClaims()`. Essa arquitetura é baseada em Bearer token, não em cookie SSR.
- `client.ts` usa `createClient` de `@supabase/supabase-js` com armazenamento customizado que conversa com o preview/editor Lovable. O arquivo contém tratamento de URLs e variáveis específicas da infraestrutura Lovable.
- `client.server.ts` cria cliente com service-role e ignora RLS. Deve continuar estritamente servidor-only; o uso precisa ser auditado e reduzido ao mínimo.
- `/_authenticated/route.tsx` desativa SSR (`ssr: false`) porque a sessão é mantida no navegador. Migrar para cookies permite reavaliar essa limitação.

### Arquitetura de destino para TanStack Start

A documentação oficial atual do Supabase para TanStack Start recomenda `@supabase/ssr` e dois clientes:
- browser: `createBrowserClient`, usando `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`;
- servidor: `createServerClient` por requisição, usando os cookies recebidos e gravando atualizações com `getCookies`, `setCookie` e `setResponseHeader` de `@tanstack/react-start/server`.

O servidor nunca deve compartilhar uma instância autenticada entre requisições. A função que protege dados deve validar a sessão do cookie com `getClaims()` ou `getUser()` no servidor. Não confiar em `getSession()` como validação de identidade no servidor nem em `user_metadata` para autorização. RLS continua sendo a barreira final no banco.

### Arquivos que exigem mudança coordenada

1. `package.json` e `bun.lock`: adicionar `@supabase/ssr` com versão fixada e lockfile regenerado pelo Bun.
2. `src/integrations/supabase/client.ts`: substituir cliente atual/broker por cliente browser SSR.
3. Novo cliente servidor por requisição usando cookies do TanStack Start.
4. `src/integrations/lovable/index.ts`: retirar a integração Lovable após a nova rota OAuth estar pronta.
5. `src/routes/auth.tsx`: chamar `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } })`; remover login Lovable.
6. Nova rota callback OAuth para `exchangeCodeForSession`.
7. `src/hooks/use-auth.ts`: obter estado de sessão Supabase e papel do usuário sem executar autoelevação.
8. `src/routes/_authenticated/route.tsx`: proteger via sessão validada no servidor; reavaliar `ssr: false`.
9. `src/start.ts`, `auth-attacher.ts` e `auth-middleware.ts`: remover a dependência de injeção Bearer do navegador e validar a sessão de cookie por requisição nas funções protegidas.
10. Remover `previewAuthStorage.ts` e dependência `@lovable.dev/cloud-auth-js` apenas depois de nenhuma referência permanecer.

### Dependências externas e teste

O projeto atualmente tem `@supabase/supabase-js` em `package.json`, mas não declara `@supabase/ssr`. Não é correto editar somente o `package.json`: o `bun.lock` deve ser regenerado com a versão efetivamente instalada. Este ambiente não executa o Bun nem o build do projeto, então a implementação de código não foi iniciada para evitar deixar lockfile inconsistente ou afirmar testes que não foram executados.

## Verificação atual do projeto Supabase independente

Consulta de leitura realizada em 15/12/2026:
- Projeto `racha-do-amanhecer-prod`, região `sa-east-1`, status `ACTIVE_HEALTHY`, PostgreSQL 17.12.
- Schema `public`: nenhuma tabela criada.
- Advisors de segurança e performance: nenhum alerta retornado no banco vazio.

A ausência de alertas no banco vazio não valida as migrações que ainda não foram aplicadas. É necessário executar os advisors novamente após a criação do schema.

## Referência técnica atual

O guia oficial Supabase para TanStack Start confirma o uso de `@supabase/ssr`, `createBrowserClient` e `createServerClient` com cookies. A arquitetura descrita acima segue esse quickstart e as orientações de SSR atuais.
