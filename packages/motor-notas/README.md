# @gerenciador/motor-notas

Motor de cálculo de notas do Gerenciador Acadêmico: funções puras em TypeScript,
sem dependências. Licença MIT: pode usar no seu projeto.

## O que calcula

- **Média** de uma disciplina, em quatro estratégias:
  - `ponderada`: cada nota normalizada pela nota máxima e ponderada pelo peso, com
    descarte das N menores e "sem nota conta como zero" opcionais;
  - `porTipo`: média dentro de cada tipo (provas, listas...) e depois entre os tipos;
  - `formula`: fórmula escrita pela pessoa, numa linguagem própria e segura
    ([guia](../../docs/formulas.md));
  - `composta`: disciplina com componentes ponderados por créditos mais avaliações
    gerais (como a anual integrada da Poli).
- **Detalhamento** passo a passo e **situação** (aprovado, atenção, reprovado, indefinido).
- **Nota necessária** em uma ou mais avaliações para chegar a uma meta.
- **Mapa de aprovação** para duas avaliações ("e se eu tirar X e Y?").
- **Média ponderada por créditos** (com ou sem reprovações).
- **Faltas**: limite pela presença mínima e contagem de aulas a partir da grade.

## Exemplo

```ts
import { calcularMedia, calcularNotaNecessaria, descreverPasso } from '@gerenciador/motor-notas';

const disciplina = {
  criterio: { escala: 10, notaMinima: 5, casasDecimais: 2, estrategia: { tipo: 'ponderada' } },
  avaliacoes: [
    { id: 'p1', nome: 'P1', tipo: 'Prova', nota: 4, peso: 1 },
    { id: 'p2', nome: 'P2', tipo: 'Prova', nota: null, peso: 1 },
  ],
} as const;

calcularNotaNecessaria(disciplina, { alvos: ['p2'] });
// { status: 'possivel', meta: 5, notas: { p2: 6 }, mediaResultante: 5 }

calcularMedia(disciplina).passos.map(descreverPasso);
// ['P2: sem nota, fica fora do cálculo', 'P1: (4/10) × (1/1) = 0,4', 'Média: 4 (escala 10)']
```

## Garantias

- Testes unitários, de propriedade (fast-check) e de **paridade com a v1**: o
  código antigo está em `test/v1` e serve de oráculo. As diferenças intencionais
  estão no [ADR 0005](../../docs/adr/0005-motor-de-notas.md).
- Nada de `eval` ou `Function`; fórmulas com limite de tamanho e profundidade.
- Funções puras: o mesmo dado sempre dá o mesmo resultado.

## Scripts

```bash
pnpm --filter @gerenciador/motor-notas typecheck
pnpm --filter @gerenciador/motor-notas build   # gera dist/ com .js e .d.ts
pnpm test                                      # na raiz do repositório
```
