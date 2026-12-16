# 0015. App: rotas com TanStack Router e dados no IndexedDB com Dexie

- Status: aceita
- Data: 2026-12-15
- Detalha o ADR 0002 (PWA local-first)

## Contexto

O app precisa abrir rápido no celular, funcionar sem internet e mostrar notas
que também estão na conta (ADR 0002). A v1 trocava de tela por `useState`,
sem endereço (URL), e guardava tudo num JSON no `localStorage`.

## Decisão

- **Rotas com TanStack Router**, definidas em código e tipadas (parâmetros como
  o id da disciplina são checados pelo TypeScript). Cada tela vira um pedaço
  separado do pacote, baixado só quando aberto.
  - Públicas: `/` (apresentação), `/como-tratamos-seus-dados`, `/criadora`,
    `/termos`, `/privacidade`, `/entrar`, `/criar-conta`, `/recuperar-senha`,
    `/redefinir-senha`.
  - App: `/app` (início), `/app/disciplinas`, `/app/disciplinas/$id`,
    `/app/simular`, `/app/mais` (configurações, backup, feedback e sobre).
    `/app/agenda` entra na Fase 2.
  - Demonstração: `/demonstracao` abre o app com dados de exemplo.
- **O banco local é a fonte da tela.** A interface lê e grava no IndexedDB pelo
  Dexie e se atualiza sozinha quando os dados mudam (`useLiveQuery`). A
  sincronização (ADR 0016) roda por baixo, sem a tela esperar a rede.
- **Um banco local por conta** (`gerenciador-<id da conta>`): duas contas no
  mesmo aparelho nunca se misturam, e sair apaga só o banco daquela conta.
- **Demonstração num banco à parte** (`gerenciador-demonstracao`), recriado a
  cada entrada com os exemplos e apagado ao sair. Nada dele sincroniza.
- **Toda gravação passa pelos esquemas Zod** do pacote `esquemas` antes de
  entrar no banco local, e entra também na fila de sincronização.
- **Ids criados no aparelho** (`crypto.randomUUID()`), para criar disciplinas
  e avaliações sem internet.
- **Sem TanStack Query:** os dados da tela vêm do banco local, e as poucas
  chamadas à API (conta, sessão, sincronização, feedback) usam um cliente
  `fetch` pequeno, com Zod na resposta.

## Alternativas descartadas

- **React Router:** familiar, mas sem a checagem de tipos de rotas e
  parâmetros que o TanStack Router dá.
- **Rotas por arquivos com gerador:** útil em apps grandes; aqui são cerca de
  15 telas, e a lista em código fica mais fácil de ler e revisar.
- **TanStack Query:** resolve cache de dados do servidor, que este app quase não
  tem: o servidor só guarda e sincroniza.
- **Redux, Zustand e afins:** o banco local já é o estado compartilhado.
- **localStorage (como na v1):** síncrono, limitado a poucos MB e sem consultas.
- **RxDB, PouchDB, Replicache, ElectricSQL:** trazem protocolos de
  sincronização prontos, mas com peso, serviço externo ou licença que não
  cabem num projeto gratuito e pequeno.

## Consequências

- Endereços de verdade: dá para compartilhar o link de uma tela e o botão
  "voltar" do celular funciona.
- O app precisa tratar "ainda não sincronizado" e dados de outro aparelho
  chegando enquanto a tela está aberta (o `useLiveQuery` já redesenha).
- Referências entre registros (disciplina → período, cenário → disciplina)
  são conferidas no aparelho, porque o servidor recebe cada registro sozinho.
- Custo: R$ 0. Dependências novas: `@tanstack/react-router`, `dexie` e
  `dexie-react-hooks` (todas MIT ou Apache-2.0).
