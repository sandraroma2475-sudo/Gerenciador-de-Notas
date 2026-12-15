# API (Go)

Esqueleto da API do Gerenciador Acadêmico. Por enquanto só responde
`GET /api/saude`, mas já tem a pilha de segurança que todas as rotas vão usar.

```bash
go test ./...               # o CI roda com -race (no Windows, -race exige um compilador C)
go run ./cmd/api            # http://127.0.0.1:8080/api/saude
```

Configuração por variáveis de ambiente (modelo em `../../.env.example`):
`PORT`, `AMBIENTE` (`desenvolvimento` ou `producao`), `HOST` e `NIVEL_LOG`.
No desenvolvimento a API escuta só em `127.0.0.1`: ninguém da sua rede acessa e
o Windows não pergunta sobre o firewall. Em produção, todas as interfaces.

## Estrutura

```
cmd/api/            inicialização, timeouts e desligamento com calma
internal/config/    leitura e validação das variáveis de ambiente
internal/httpx/     respostas JSON e middlewares
internal/saude/     GET /api/saude
internal/servidor/  rotas e ordem dos middlewares
```

## Middlewares (de fora para dentro)

1. **IDRequisicao:** id aleatório por requisição (`X-Request-Id`).
2. **RegistrarRequisicoes:** log com rota, status e duração; sem caminho real,
   query string, corpo, IP ou navegador (LGPD).
3. **Recuperar:** panic vira 500 genérico, sem vazar detalhes.
4. **CabecalhosDeSeguranca:** nosniff, CSP, frame-ancestors, no-store; HSTS em produção.
5. **LimitarCorpo:** 1 MiB por requisição.
6. **ProtegerCSRF:** barra escrita vinda de outro site (Sec-Fetch-Site e Origin) e exige JSON.

Decisões em [ADR 0004](../../docs/adr/0004-api-em-go.md).
