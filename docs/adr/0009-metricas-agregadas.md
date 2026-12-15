# 0009. Métricas só agregadas, sem notas e sem identificar ninguém

- Status: aceita
- Data: 2026-12-13

## Contexto

Para apresentar o projeto e decidir o que melhorar, a autora quer números de
uso, "mas jamais tratando dados de notas das pessoas".

## Decisão

- Só **contagens diárias agregadas** (ex.: contas criadas, disciplinas criadas por
  origem, uso de cada função).
- **Sem id de usuário, sem IP, sem notas**, sem eventos individuais guardados.
- Recortes com **menos de 10 pessoas ficam ocultos**, para não reidentificar
  ninguém (ex.: curso pequeno).
- Só cookies necessários; nada de analytics de terceiros.

## Alternativas descartadas

- **Google Analytics:** cookies de rastreamento e mais um terceiro com dados.
- **Plausible ou similares:** bons, mas pagos ou com servidor próprio.
- **Log de eventos por pessoa:** permite reidentificação e não é necessário.

## Consequências

- Menos detalhe para análise, em troca de privacidade por padrão.
- O painel da administradora checa o papel no servidor em toda rota.
