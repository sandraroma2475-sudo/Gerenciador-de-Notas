# Como contribuir

Que bom que você quer ajudar! Este projeto é feito por estudantes, para estudantes.

## Antes de começar

- Leia os [princípios no README](README.md#princípios) e os [ADRs](docs/adr):
  eles explicam por que as coisas são como são.
- Para algo maior que um ajuste pequeno, abra uma issue antes, para combinar a ideia.
- Falha de segurança não vira issue: veja [SECURITY.md](SECURITY.md).

## Preparando o ambiente

Requisitos: Node 24 (ou 22.12+), pnpm 12 e Go 1.24+.

```bash
pnpm install
pnpm verificar        # lint, tipos, testes e build
cd apps/api && go test ./...   # o CI também roda com -race (no Windows, -race exige um compilador C)
```

## Convenções

- **TypeScript estrito** por padrão; nada de `any` sem justificativa.
- **Nomes do domínio em português**: `disciplina`, `avaliacao`, `semestre`,
  `notaNecessaria`. Termos técnicos podem ficar em inglês.
- **Funções de cálculo são puras** e vêm com teste. Mudou uma regra de cálculo?
  Teste novo e, se o resultado diverge da v1, uma entrada no ADR 0005.
- **Regras da USP** só com fonte. Sem fonte, marque como "a verificar".
- **Textos para quem usa o site** em português claro e sem pressão (ADR 0010).
- **Visual:** cores só pelos tokens de `apps/web/src/estilo/tokens.css`, com
  contraste conferido no claro e no escuro; animação só dentro das regras do
  ADR 0013 (curta, com propósito e desligada por "reduzir movimento").
- Formatação e lint pelo Biome (`pnpm format`) e `gofmt` no Go.
- Mudou tela? Rode também `pnpm e2e` (Playwright com axe, nos modos claro e escuro).

## Dados pessoais

**Nunca** coloque em testes, exemplos, issues ou prints: notas reais, nomes,
e-mails, número USP ou trechos de histórico de alguém. Use dados inventados.

## Pull requests

1. Crie uma branch a partir da `main`.
2. Faça commits pequenos, com mensagens no imperativo ("Corrige arredondamento da média").
3. Rode `pnpm verificar` (e os testes do Go, se mexeu na API).
4. Abra o pull request preenchendo o modelo. A mantenedora revisa; o CI precisa estar verde.

## Licença das contribuições

Ao contribuir, você concorda que sua contribuição seja licenciada sob a licença
do pacote em que ela entra: AGPL-3.0 no app e MIT no `packages/motor-notas`.
