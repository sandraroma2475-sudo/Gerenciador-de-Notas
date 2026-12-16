# 0004. API em Go, só com a biblioteca padrão e poucas dependências

- Status: aceita
- Data: 2026-12-13
- Detalhada pelo ADR 0018 (implantação)

## Contexto

A autora quer aprender e mostrar Go num projeto real. A API faz pouco
(autenticação, sincronização por registro, cotas da IA, métricas), mas precisa
ser segura, barata em memória e rápida para iniciar em ambiente serverless.

## Decisão

- **Go com `net/http`** (rotas com método e padrão, do Go 1.22+), `log/slog`
  para logs estruturados, `pgx` para o Postgres, `sqlc` para gerar código das
  consultas e `goose` para migrações (essas três entram na Fase 1).
- **Pacotes por domínio** dentro de `internal/` (ex.: `saude`, `contas`,
  `sincronizacao`), interfaces pequenas definidas por quem usa, núcleo funcional
  sem efeitos colaterais e casca fina de HTTP e banco.
- **Pilha de segurança desde o primeiro endpoint:** id por requisição, logs sem
  dados pessoais, recuperação de panic sem vazar detalhes, cabeçalhos de
  segurança, limite de corpo (1 MiB) e proteção contra CSRF (Sec-Fetch-Site,
  Origin e exigência de JSON).
- **Contrato único:** os esquemas Zod geram JSON Schema/OpenAPI e os tipos do Go
  são gerados a partir dele (Fase 1), para front e API não divergirem.
- **Versão:** o `go.mod` declara Go 1.24 como mínimo; o CI compila com a versão
  estável mais recente. Antes do primeiro deploy a diretiva sobe para a versão
  estável, e a proteção de CSRF passa a usar `http.CrossOriginProtection` (Go 1.25+).

## Alternativas descartadas

- **Node/TypeScript na API:** uma linguagem só, mas a autora quer Go, e o Go usa
  menos memória e inicia mais rápido.
- **Java/Spring:** início lento em serverless e mais memória.
- **Front falando direto com o Supabase (só RLS):** um erro de política expõe o
  banco inteiro; vazamentos desse tipo já aconteceram em vários projetos. A API
  em Go é a única porta.

## Consequências

- Duas linguagens no repositório (TypeScript e Go), cada uma com seu CI.
- O runtime de Go na Vercel está em beta: se der problema, o plano B é a Cloudflare (ADR 0003).
