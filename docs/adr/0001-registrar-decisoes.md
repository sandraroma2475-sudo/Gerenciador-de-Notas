# 0001. Registrar decisões em ADRs

- Status: aceita
- Data: 2026-12-13

## Contexto

A v1 foi feita rápido, com ajuda de IA, e as decisões ficaram espalhadas em
notas de sessão. Ninguém (nem a autora, meses depois) conseguia saber por que
algo era de um jeito. A v2 é um projeto aberto, apresentado a um grupo de
extensão e usado como portfólio: quem chega precisa entender o porquê.

## Decisão

Toda decisão que muda arquitetura, stack, dados, segurança ou o que entra e sai
do produto vira um ADR curto em `docs/adr`, numerado em sequência, com:
Contexto, Decisão, Alternativas descartadas e Consequências (e custo, quando houver).

Regras de domínio da USP que ainda não foram conferidas aparecem marcadas como
**a verificar**, nunca como fato.

## Alternativas descartadas

- **Só o README:** mistura "como usar" com "por que é assim" e envelhece mal.
- **Wiki do GitHub:** fica fora do código, sem revisão em pull request.

## Consequências

- Mudança grande exige um ADR no mesmo pull request.
- Decisões antigas continuam legíveis: quando mudam, ganham "substituída por NNNN".
