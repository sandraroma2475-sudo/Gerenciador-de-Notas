# 0010. Sem lembretes, rankings nem contagens regressivas

- Status: aceita
- Data: 2026-12-13

## Contexto

O público são bixos no primeiro ano, fase de muita ansiedade. A autora decidiu:
"esse site não pode gerar pressão por notas".

## Decisão

- **Nada de** notificações, lembretes, sequências de dias, rankings, comparação
  com colegas ou contagem regressiva para provas.
- O sino de notificações da v1 sai.
- Linguagem neutra: "atenção" em vez de alertas alarmantes; a situação
  "reprovado" aparece só quando a média final está definida.
- A nota necessária é informação, não meta: a tela não insiste nela.

## Alternativas descartadas

- **Lembretes opcionais:** mesmo opcionais, empurram o produto para a lógica de
  engajamento, que é o contrário do que se quer aqui.

## Consequências

- O modelo de pull request pede para conferir textos novos contra este princípio.
- Funções futuras (planejador de estudos, por exemplo) passam por este filtro.
