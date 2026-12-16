# 0002. PWA local-first, com a conta como fonte da verdade

- Status: aceita
- Data: 2026-12-13
- Detalhada pelos ADRs 0015 (rotas e dados no app) e 0016 (sincronização)

## Contexto

Na v1, cada mudança mandava o JSON inteiro da pessoa para o servidor, o site
consultava o servidor a cada 5 segundos (polling) e os dados ficavam no
navegador mesmo depois de sair da conta. Isso gasta o plano gratuito, perde
dados quando dois aparelhos editam ao mesmo tempo e expõe notas em computador
compartilhado.

A autora quer que as notas apareçam em qualquer aparelho e que o site funcione
no celular como um app.

## Decisão

- **PWA instalável** (React 19 + TypeScript + Vite + vite-plugin-pwa), responsiva
  para celular, tablet e computador.
- **A conta é a fonte da verdade.** O aparelho guarda uma cópia no IndexedDB
  (Dexie) para abrir rápido e funcionar sem internet.
- **Sincronização por registro, com versão.** Cada disciplina, avaliação etc.
  vai sozinha; o servidor recusa (409) uma gravação feita sobre versão antiga e
  o app resolve o conflito. Nada de mandar o banco inteiro.
- **Sem polling.** Sincroniza ao abrir, ao voltar para a aba e depois de cada
  mudança, com espera crescente em caso de falha.
- **Cálculo no aparelho**, pelo motor de notas (ADR 0005). O servidor só guarda.
- **Sair da conta apaga** o IndexedDB, o cache do service worker e o estado da tela.

## Alternativas descartadas

- **App nativo (React Native, Flutter):** duas lojas, revisão, taxa da Apple e
  outra base de código para manter sozinha.
- **Site só online:** sem uso offline e com mais chamadas ao servidor.
- **Só no aparelho, sem conta:** a autora pediu as notas em qualquer aparelho.

## Consequências

- Funciona offline e gasta pouco do plano gratuito.
- Precisa de uma regra clara de conflito (a definir na Fase 1, com testes).
- O app tem que tratar "ainda não sincronizado" na interface.
