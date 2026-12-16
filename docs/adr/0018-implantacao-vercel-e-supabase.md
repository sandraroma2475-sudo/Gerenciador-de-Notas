# 0018. Implantação: um projeto na Vercel com dois serviços e Supabase em São Paulo

- Status: aceita
- Data: 2026-12-15
- Detalha os ADRs 0003 (hospedagem) e 0004 (API em Go)

## Contexto

O site (React) e a API (Go) precisam ficar no mesmo endereço: o login usa
cookie `SameSite=Lax` e `__Host-`, que não atravessa domínios, e a proteção
contra CSRF compara a origem do pedido. A Vercel roda servidores Go (em beta)
e junta frontend e backend de um monorepo num só projeto com o recurso
**Services** (também em beta), com um domínio único. O preset de Go
exige `go.mod` na raiz do serviço e um servidor que escute na porta `PORT`;
a nossa API já tem `apps/api/go.mod` e `cmd/api/main.go`.

## Decisão

### Vercel

- **Um projeto no plano Hobby** ligado ao repositório, com dois serviços no
  `vercel.json`:
  - `web`: `apps/web`, build do Vite, arquivos estáticos na CDN;
  - `api`: `apps/api`, preset Go, entrada `cmd/api/main.go`.
- Rotas públicas: `/api/(.*)` vai para a API e o resto para o site (com
  `index.html` para as rotas do app). A API recebe o caminho original
  (`/api/saude`), como já espera.
- **Funções na região de São Paulo** (`gru1`), perto do banco.
- **Versão do Go:** a Vercel usa a diretiva do `go.mod`. Na Etapa 1.3 ela sobe
  para a versão estável atual (1.27), e a proteção contra CSRF passa a usar
  `http.CrossOriginProtection`, como previsto no ADR 0004.
- **Prévias:** cada pull request ganha uma prévia, protegida pelo login da
  Vercel (só a autora abre) e ligada ao banco de teste. Entrar com Google não
  funciona nas prévias (o Google não aceita endereços variáveis); e-mail e
  senha funcionam.
- Endereço inicial: `<nome-do-projeto>.vercel.app`, até o domínio próprio.

### Banco (Supabase, plano gratuito, região São Paulo)

- **Dois projetos:** `producao` e `teste` (o plano gratuito permite dois).
  O de teste serve às prévias e ao desenvolvimento no computador.
- **Data API desligada** nos dois (só a API em Go conversa com o banco).
- **RLS ligado em todas as tabelas**, com políticas que só liberam as linhas
  da conta fixada na transação (`app.usuario_id`, ADR 0016).
- **Dois papéis de banco:**
  - `api_gerenciador`: o que a API usa. Só lê e grava as tabelas do app, sem
    criar nem apagar tabelas. Conecta pelo pooler em modo transação (porta
    6543), o indicado para funções serverless, sem prepared statements
    nomeados.
  - `api_migracoes`: cria e altera tabelas. Usado só pelo workflow de
    migrações.
- **Migrações em SQL** versionadas em `apps/api/migracoes/`, aplicadas por um
  comando Go pequeno (`cmd/migrar`). No CI, rodam num Postgres de teste a cada
  pull request; em produção, por um workflow do GitHub Actions no ambiente
  `producao`, que só a `main` acessa, depois do merge.
- Um workflow semanal chama `/api/saude/banco` para o Supabase não pausar o
  projeto por inatividade (pausa depois de 7 dias sem uso).

### Segredos e variáveis

- Na Vercel, como variáveis sensíveis, separadas por ambiente (produção,
  prévia): conexão do banco, chave de sessão, senha de app do Gmail, segredo
  do Turnstile e credenciais do Google.
- No GitHub, só a conexão de migrações, no ambiente `producao`.
- Nada disso no repositório (`.env.example` lista os nomes, nunca os valores).

## Alternativas descartadas

- **Dois projetos na Vercel (site e API separados):** cada um com seu domínio;
  o cookie de login viraria de terceiros e o Safari o bloqueia. Fica como
  plano B, com o site repassando `/api` para a API por rewrite.
- **Funções Go soltas em `/api/*.go` (formato antigo da Vercel):** obrigaria a
  mover o `go.mod` para a raiz do repositório e a quebrar a API em funções.
- **Migrações automáticas quando a API inicia:** exigiria dar à API permissão
  de criar tabelas, o que contraria o privilégio mínimo.
- **Postgres local no computador da autora (Windows):** mais uma instalação;
  o projeto de teste do Supabase faz esse papel.

## Consequências

- Duas peças em beta (runtime de Go e Services). Se quebrarem, o plano B é o
  dos dois projetos ou um contêiner (o mesmo binário Go roda em qualquer lugar).
- Custo: R$ 0. Limites a acompanhar uma vez por mês: 1 milhão de chamadas e
  100 GB de transferência na Vercel; 500 MB de banco no Supabase.
- O primeiro deploy (só o site, com a demonstração) acontece ao fim da Etapa
  1.2; a API entra na Etapa 1.3.
