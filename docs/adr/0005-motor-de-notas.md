# 0005. Motor de notas único, linguagem de fórmulas própria e paridade com a v1

- Status: aceita
- Data: 2026-12-13

## Contexto

Na v1 a regra de cálculo estava em três lugares (`calculations.js`, `App.jsx` e
`simulationUtils.js`), com pequenas diferenças entre eles. As fórmulas
personalizadas eram avaliadas com `Function()` depois de um filtro por expressão
regular. A nota necessária tinha dois algoritmos, e um deles contava avaliações
descartadas.

Ao mesmo tempo, as regras que funcionam precisam ser preservadas: normalização
pela nota máxima, descarte das N menores, faltante = zero, cálculo por tipo,
fórmulas condicionais, nota necessária por busca e detalhamento do cálculo.

## Decisão

1. **Um pacote só, `@gerenciador/motor-notas`**: TypeScript puro, sem
   dependências, sem relógio, rede ou armazenamento. Licença MIT (ADR 0011).
   Estratégias: `ponderada`, `porTipo`, `formula` e `composta` (disciplina com
   componentes, como a anual integrada da Poli).
2. **Linguagem de fórmulas própria** (lexer, parser e avaliador), sem `eval` nem
   `Function`. Sintaxe em português: `se(cond; a; b)`, `e`, `ou`, `não`, `min`,
   `max`, `media`, `soma`, `abs`, `raiz`, `arredondar`, `temNota`; definições em
   linhas (`MP = (P1 + P2) / 2`); `;` separa argumentos e vírgula entre dígitos
   é decimal. Limites: 2.000 caracteres, 1.000 partes, 32 níveis, 30 linhas,
   50 argumentos. Guia: [docs/formulas.md](../formulas.md).
3. **Detalhamento em dados** (passos estruturados) e texto gerado à parte
   (`descreverPasso`), para a tela mostrar "como a média foi calculada".
4. **Nota necessária por busca** em passos de 0,01: binária quando a média é
   monótona; linear com fórmulas ou descarte, que podem ter degraus. Por padrão
   exige a média **sem arredondar** ≥ meta (resposta conservadora, que não
   depende de o professor arredondar); a opção `arredondada` segue a regra da
   situação.
5. **Paridade com a v1 testada**: o código da v1 foi copiado sem alteração para
   `packages/motor-notas/test/v1` e serve de oráculo em testes de propriedade
   (fast-check, milhares de casos por execução). Ponderada e por tipo dão
   resultados idênticos bit a bit.

## Diferenças intencionais em relação à v1

Os números batem com os comentários nos testes de paridade.

1. **Descarte com faltante = zero:** a avaliação sem nota (que conta zero) também
   pode ser a descartada. A v1 descartava uma nota lançada e mantinha o zero.
2. **Comparações com tolerância de 1e-9** nas fórmulas: `P >= 5` vale quando P é
   4,999999999999999 por ruído de ponto flutuante.
3. **Condição inválida é erro visível.** A v1 tratava como "falso" em silêncio. A
   migração preserva o resultado da v1 e avisa (ADR 0012).
4. **Fórmulas ignoram avaliações desligadas.** A v1 contava rascunhos não salvos
   em P, E e T.
5. **Arredondamento correto em base 10:** 4,995 vira 5,00 (a v1 dava 4,99).
6. **Nota necessária sem os defeitos da v1:** a fórmula fechada contava
   avaliações descartadas e não salvas; a busca binária devolvia "viável com 0"
   quando a meta só era atingida perto da nota máxima, quebrava quando a média
   não podia ser calculada e, por ruído de ponto flutuante, chegava a pedir 0,01
   a mais.
7. **Fórmula sem nenhuma nota lançada não tem média.** A v1 usava P = E = T = 0 e
   mostrava "reprovado" no começo do semestre.
8. **Divisão por zero em qualquer ponto da fórmula é erro.** A v1 aceitava
   infinito no meio da conta se o resultado final fosse finito.

Outras mudanças de comportamento, sem efeito nos dados migrados:

- `P1`, `P2`... contam todas as provas da lista, com ou sem nota (a v1 pulava as
  sem nota, e os nomes mudavam ao lançar uma nota). Dá para dar nome próprio a
  uma avaliação (`PSUB`) e criar grupos além de P, E e T.
- Tipos de avaliação comparados sem diferenciar maiúsculas e acentos, por
  igualdade (a v1 procurava "atividade" dentro do nome do tipo).
- A composta usa a nota mínima do critério e aceita pesos que não somam 100.

## Regras da USP marcadas "a verificar"

- Presença mínima de 70% (Resolução USP 3745/1990) e como a aula dupla conta.
- Se e como os professores arredondam a média final.
- Créditos da média ponderada: a autora informou (17/12/2026) que créditos-aula
  e créditos-trabalho não se somam, e o app pesa só pelos créditos-aula (ADR
  0019). Falta conferir num histórico real do Júpiter, ver como entram
  disciplinas só com créditos-trabalho (TCC, estágio) e se a média "limpa"
  exclui reprovações.

## Alternativas descartadas

- **Biblioteca de expressões pronta (mathjs, expr-eval):** pesada para o que
  precisamos, sintaxe em inglês e histórico de falhas de segurança em avaliadores
  genéricos.
- **Manter `Function()` com filtro:** um filtro esquecido vira execução de código.
- **Cálculo no servidor:** mais custo e não funciona offline (ADR 0002).

## Consequências

- Uma única fonte de verdade, testável sem navegador.
- Mudança de cálculo exige teste e, se divergir da v1, entrada nesta lista.
- A linguagem de fórmulas precisa de ajuda na tela, com exemplos.
