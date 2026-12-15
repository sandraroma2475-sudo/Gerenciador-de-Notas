# Guia das fórmulas de média

Quando o critério do professor não é uma média ponderada simples, a disciplina
pode usar uma fórmula. Ela é calculada no seu aparelho, por uma linguagem própria
do site (sem `eval`), e todo exemplo desta página é conferido nos testes.

## O básico

```formula
(P1 + P2) / 2
```

- `+ - * /` e parênteses funcionam como na calculadora; `^` é potência.
- Vírgula **entre dígitos** é decimal: `0,7 * P` é o mesmo que `0.7 * P`.
- Funções separam os argumentos com **ponto e vírgula**: `max(P1; P2)`.
- Maiúsculas e acentos não importam: `Média(p1; P2)` é igual a `media(P1; P2)`.

## Variáveis

| Variável            | O que vale                                                                                            |
| ------------------- | ----------------------------------------------------------------------------------------------------- |
| `P1`, `P2`, `P3`... | A nota de cada prova, na ordem da lista (contando as que ainda não têm nota).                         |
| `E1`, `E2`...       | A nota de cada atividade (listas, exercícios).                                                        |
| `T1`, `T2`...       | A nota de cada trabalho.                                                                              |
| `P`, `E`, `T`       | Média ponderada (pelos pesos) das provas, atividades ou trabalhos com nota. Sem nenhuma nota, vale 0. |
| Nome próprio        | Uma avaliação pode ter um nome só dela, como `PSUB` ou `REC`.                                         |

As notas entram como foram digitadas (sem converter para a escala).

## Definições em linhas

Cada linha pode guardar um valor com nome; a última linha é a média.

```formula
MP = (P1 + 2 * P2) / 3
ME = media(E1; E2; E3)
se(MP >= 5 e ME >= 5; 0,8 * MP + 0,2 * ME; min(MP; ME))
```

## Condições

`se(condição; valor se verdadeiro; valor se falso)`. Comparações: `>`, `>=`, `<`,
`<=`, `=` (ou `==`) e `<>` (ou `!=`). Para juntar condições, use `e`, `ou` e `não`.

```formula
se(P >= 5 ou E >= 7; (P + E) / 2; min(P; E))
```

## Funções

| Função          | Exemplo             | Resultado                             |
| --------------- | ------------------- | ------------------------------------- |
| `min` / `menor` | `min(P1; P2)`       | A menor                               |
| `max` / `maior` | `max(P1; P2)`       | A maior                               |
| `media`         | `media(E1; E2; E3)` | Média simples                         |
| `soma`          | `soma(E1; E2)`      | Soma                                  |
| `abs`           | `abs(P1 - P2)`      | Valor absoluto                        |
| `raiz`          | `raiz(P * E)`       | Raiz quadrada                         |
| `arredondar`    | `arredondar(MF; 1)` | Arredonda (meio para cima)            |
| `se`            | `se(P >= 5; P; 0)`  | Escolhe um valor                      |
| `temNota`       | `temNota(PSUB)`     | Verdadeiro se a avaliação já tem nota |

## Exemplos de critérios comuns

Prova substitutiva que entra no lugar da menor prova, se for feita:

```formula
MENOR = min(P1; P2; P3)
SOMA = P1 + P2 + P3
se(temNota(PSUB); (SOMA - MENOR + max(MENOR; PSUB)) / 3; SOMA / 3)
```

Média geométrica entre provas e exercícios:

```formula
raiz(P * E)
```

Média harmônica, comum quando o professor quer exigir equilíbrio:

```formula
se(P + E > 0; 2 * P * E / (P + E); 0)
```

## Quando a fórmula não calcula

A média fica em branco, com o motivo, quando: falta a nota de uma avaliação
usada (ex.: `P3` ainda sem nota), a fórmula tem erro de escrita, aparece uma
divisão por zero ou a fórmula usa uma avaliação que não existe. Para usar uma
avaliação que talvez nunca aconteça (substitutiva), use `temNota`.
