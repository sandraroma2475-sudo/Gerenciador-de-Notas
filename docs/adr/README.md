# Registros de decisão de arquitetura (ADRs)

Cada decisão importante do projeto fica registrada aqui, com o contexto, as
alternativas descartadas e as consequências. Uma decisão nunca é apagada: quando
muda, um ADR novo a substitui e o antigo ganha o status "substituída por NNNN".

| Nº                                            | Decisão                                                                     | Status |
| --------------------------------------------- | --------------------------------------------------------------------------- | ------ |
| [0001](0001-registrar-decisoes.md)            | Registrar decisões em ADRs                                                  | Aceita |
| [0002](0002-pwa-local-first.md)               | PWA local-first, com a conta como fonte da verdade                          | Aceita |
| [0003](0003-hospedagem-gratuita.md)           | Hospedagem gratuita: Vercel + Supabase (São Paulo)                          | Aceita |
| [0004](0004-api-em-go.md)                     | API em Go, só com a biblioteca padrão e poucas dependências                 | Aceita |
| [0005](0005-motor-de-notas.md)                | Motor de notas único, linguagem de fórmulas própria e paridade com a v1     | Aceita |
| [0006](0006-autenticacao.md)                  | Autenticação própria e demonstração no lugar de "usar sem conta"            | Aceita |
| [0007](0007-historico-no-aparelho.md)         | Histórico em PDF lido só no aparelho                                        | Aceita |
| [0008](0008-assistente-de-ia.md)              | Assistente de IA gratuito e com escopo travado                              | Aceita |
| [0009](0009-metricas-agregadas.md)            | Métricas só agregadas, sem notas e sem identificar ninguém                  | Aceita |
| [0010](0010-sem-pressao-por-notas.md)         | Sem lembretes, rankings nem contagens regressivas                           | Aceita |
| [0011](0011-codigo-aberto.md)                 | Código aberto: AGPL-3.0 no app, MIT no motor, com proteções                 | Aceita |
| [0012](0012-backup-e-migracao.md)             | Formato de backup v2 e migração da v1                                       | Aceita |
| [0013](0013-identidade-visual.md)             | Identidade visual "Caderno", com movimento contido                          | Aceita |
| [0014](0014-interface-css-e-radix.md)         | Interface: CSS do Caderno com componentes do Radix, sem Tailwind            | Aceita |
| [0015](0015-rotas-e-dados-no-app.md)          | App: rotas com TanStack Router e dados no IndexedDB com Dexie               | Aceita |
| [0016](0016-sincronizacao-por-registro.md)    | Sincronização por registro, com versão e cursor                             | Aceita |
| [0017](0017-contas-sessoes-e-email.md)        | Contas e sessões: detalhes de segurança e e-mail pelo Gmail do projeto      | Aceita |
| [0018](0018-implantacao-vercel-e-supabase.md) | Implantação: um projeto na Vercel com dois serviços e Supabase em São Paulo | Aceita |
| [0019](0019-edicao-no-aparelho.md)            | Edição no aparelho: transações, desfazer e rascunho do critério             | Aceita |

Modelo para um ADR novo: copie qualquer um deles e mantenha as seções
Contexto, Decisão, Alternativas descartadas e Consequências.
