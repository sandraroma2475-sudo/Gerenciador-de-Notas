# Gerenciador Acadêmico

> Nome provisório. Versão 2 do [Gerenciador de Notas](https://stunning-sorbet-9e29ec.netlify.app/), reconstruída do zero.

Médias, nota necessária, faltas e histórico para estudantes da USP, pensado
primeiro para quem está no primeiro ano. As contas são feitas no seu aparelho; a
conta guarda os dados para você abrir em qualquer lugar.

**Status:** Fase 0 (fundação) concluída; Fase 1 (MVP) em andamento, no
[roteiro](docs/fase-1.md). Ainda não há site no ar com esta versão.

## Princípios

- **Privacidade primeiro.** Não pedimos número USP nem e-mail USP. O PDF do
  histórico é lido no aparelho e nunca vai para o servidor. Métricas só
  agregadas, sem notas.
- **Sem pressão por notas.** Sem lembretes, rankings ou contagens regressivas.
- **Custo zero.** Só planos gratuitos; nada de API paga.
- **Contas que batem.** O motor de notas é testado contra o código da versão
  antiga: a mesma disciplina dá a mesma média, salvo correções documentadas.

## O que já existe

| Pasta                                          | O que é                                                                                                                                                     |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`packages/motor-notas`](packages/motor-notas) | Motor de cálculo (MIT): média ponderada, por tipo, por fórmula e composta; nota necessária; mapa de aprovação; ponderada por créditos; simulador de faltas. |
| [`packages/esquemas`](packages/esquemas)       | Esquemas dos dados (Zod), formato de backup v2 e migração do backup da v1.                                                                                  |
| [`apps/api`](apps/api)                         | Esqueleto da API em Go, com a pilha de segurança.                                                                                                           |
| [`apps/web`](apps/web)                         | Esqueleto do app (React + Vite) usando o motor, já com a identidade visual "Caderno" (claro e escuro).                                                      |
| [`docs/adr`](docs/adr)                         | Decisões de arquitetura, com motivos e alternativas.                                                                                                        |
| [`docs/formulas.md`](docs/formulas.md)         | Guia da linguagem de fórmulas.                                                                                                                              |
| [`docs/fase-1.md`](docs/fase-1.md)             | Roteiro da Fase 1, etapa por etapa.                                                                                                                         |
| [`docs/implantacao.md`](docs/implantacao.md)   | Contas, serviços e variáveis para colocar o site no ar.                                                                                                     |

## Rodando no seu computador

Requisitos: Node 24 (ou 22.12+), pnpm 12 e Go 1.24+.

```bash
pnpm install
pnpm verificar        # lint, cores, tipos, testes e build (o mesmo que o CI roda)
pnpm --filter @gerenciador/web dev   # app em http://localhost:5173

# Testes de ponta a ponta e de acessibilidade (na primeira vez, baixe o Chromium):
pnpm --filter @gerenciador/web exec playwright install chromium
pnpm e2e

cd apps/api && go test ./... && go run ./cmd/api   # API em http://127.0.0.1:8080/api/saude
```

## Arquitetura em uma frase

PWA local-first (React 19 + TypeScript) que calcula tudo no aparelho e
sincroniza registro por registro com uma API em Go na Vercel, que guarda os
dados num Postgres do Supabase em São Paulo. Os detalhes e os porquês estão nos
[ADRs](docs/adr).

## Roadmap

| Fase               | Período (estimado)  | Entrega                                                                           |
| ------------------ | ------------------- | --------------------------------------------------------------------------------- |
| 0. Fundação        | dez/2026 – jan/2027 | ADRs, monorepo com CI, motor com paridade, backup v2 _(este código)_              |
| 1. MVP             | jan/2027            | Login, demonstração, disciplinas e simulador, sincronização, PWA, deploy          |
| 2. Onboarding USP  | fev/2027            | Histórico em PDF, catálogo do JupiterWeb, grade, faltas, calendário, beta fechado |
| 3. IA e comunidade | mar – abr/2027      | Assistente de critério, critérios da turma, planejador de estudos                 |
| 4. Crescimento     | abr – jun/2027      | Métricas, depoimentos, passkeys, pré-requisitos                                   |

## Segurança

Achou uma falha? Relate em particular pela aba **Security → Report a
vulnerability** deste repositório. Detalhes em [SECURITY.md](SECURITY.md).

## Contribuindo

Veja [CONTRIBUTING.md](CONTRIBUTING.md) e o [código de conduta](CODE_OF_CONDUCT.md).

## Licença

- App (site e API): [GNU AGPL-3.0](LICENSE).
- Motor de notas (`packages/motor-notas`): [MIT](packages/motor-notas/LICENSE).
- Fontes Fraunces, Inter e Caveat: SIL Open Font License 1.1, empacotadas pelo
  [Fontsource](https://fontsource.org).

Copyright © 2026 as autoras e os autores do Gerenciador Acadêmico.
