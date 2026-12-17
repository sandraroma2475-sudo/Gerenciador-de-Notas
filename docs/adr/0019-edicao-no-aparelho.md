# 0019. Edição no aparelho: transações, desfazer e rascunho do critério

- Status: aceita
- Data: 2026-12-17
- Detalha o ADR 0015 (dados no IndexedDB com Dexie)

## Contexto

Na Etapa 1.2a o app passou a gravar de verdade: semestres, disciplinas,
avaliações, notas e critérios ficam no IndexedDB do navegador. Três riscos
apareceram ao montar as telas:

- **Edições que se apagam.** Lançar a P1 e, logo em seguida, a P2 dispara duas
  gravações. Se cada uma partir da disciplina que a tela tinha na mão, a
  segunda pode sobrescrever a primeira antes de a tela se atualizar.
- **Apagar por engano.** No celular, um toque errado no menu apaga uma
  avaliação ou uma disciplina inteira com as notas.
- **Critério pela metade.** Trocar de "média ponderada" para "fórmula" no meio
  do caminho, salvando a cada toque, deixaria a média errada (ou sem média)
  enquanto a pessoa ainda escreve a fórmula.

## Decisão

- **Toda mudança numa disciplina é uma função pura** (`dominio/edicao.ts`:
  lançar nota, acrescentar ou apagar avaliação, mexer nas partes, aplicar o
  critério) **aplicada pelo repositório dentro de uma transação**, sobre a versão
  mais nova do banco (`atualizarDisciplina`). Duas edições seguidas nunca se
  apagam, e as funções puras têm teste sem navegador.
- **Toda gravação passa pelo esquema Zod** antes de entrar no banco. Um erro de
  validação vira aviso na tela, nunca dado inválido guardado.
- **Desfazer em vez de "tem certeza?"** para o que é pequeno (avaliação, parte):
  o aviso traz "Desfazer" e devolve o item na mesma posição. **Confirmação e
  desfazer** para o que é grande (disciplina, semestre com disciplinas).
- **Cenários acompanham as avaliações:** ao apagar uma avaliação, as notas dela
  saem dos cenários salvos (o backup continua válido), e o "Desfazer" as devolve.
- **Notas salvam na hora** (ao sair do campo ou com Enter), com um visto de
  confirmação. **O critério é um rascunho**: a pessoa mexe, vê a média mudar numa
  prévia e só então salva ou desfaz. Sair da página com rascunho pendente pede
  confirmação; trocar de aba não perde o rascunho.
- **Acessibilidade das camadas:** janelas modais deixam o resto da página
  `inert` (além do `aria-hidden` do Radix), para nada lá fora receber foco; ao
  fechar, o foco volta ao botão que abriu. Menus de ações não são modais.
- **Até as contas existirem (Etapa 1.4)**, o app usa um banco só deste
  navegador (`gerenciador-local`), avisado no topo das telas. No site publicado,
  antes das contas, o app abre só a demonstração (Etapa 1.2b).
- **Média do semestre** ponderada só pelos créditos-aula, com as reprovações
  (média "suja"). Crédito-aula e crédito-trabalho são unidades diferentes e não
  se somam (informado pela autora em 17/12/2026; conferir com um histórico real
  do Júpiter). Disciplina só com créditos-trabalho (TCC, estágio) fica fora da
  média, o que segue "a verificar" (ADR 0005). A regra está num lugar só
  (`creditosDaPonderada`).

## Alternativas descartadas

- **Gravar a disciplina inteira que a tela tem** (como a v1 fazia com o estado
  todo): simples, mas perde edições rápidas e briga com a sincronização.
- **"Tem certeza?" para tudo:** cansa e ensina a clicar em "sim" sem ler.
- **Salvar o critério a cada toque:** a média pisca errada enquanto a pessoa
  monta a fórmula, e um critério inválido iria para o banco.
- **Só `aria-hidden` no fundo das janelas (padrão do Radix):** o axe aponta
  elementos focáveis escondidos; o `inert` resolve no próprio navegador.

## Consequências

- O repositório é o único lugar que escreve no banco; as telas só chamam as
  funções dele. A fila de sincronização (Etapa 1.5) entra nesse mesmo ponto.
- Um "Desfazer" depois de outras edições devolve só o item apagado, sem
  desfazer o que veio depois.
- Custo: R$ 0. Nenhuma dependência nova além das do ADR 0015.
