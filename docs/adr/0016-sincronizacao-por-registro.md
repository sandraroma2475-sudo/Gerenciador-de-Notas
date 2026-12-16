# 0016. Sincronização por registro, com versão e cursor

- Status: aceita
- Data: 2026-12-15
- Detalha o ADR 0002 (PWA local-first)

## Contexto

Toda conta guarda os dados na nuvem e o aparelho tem uma cópia para funcionar
sem internet (ADR 0002). Na v1, cada edição mandava o JSON inteiro, o site
consultava o servidor a cada 5 segundos e dois aparelhos se sobrescreviam. O
plano gratuito da Vercel tem 1 milhão de chamadas por mês (ADR 0003): cada
chamada conta.

## Decisão

**O que sincroniza.** Cada item é um registro com id próprio, nas coleções
`perfil`, `periodos`, `disciplinas` (com as avaliações e os componentes
dentro), `cenarios` e, na Fase 2, `blocos` (grade) e `eventos` (agenda).

**Uma chamada só faz tudo.** `POST /api/sincronizar` envia o que mudou no
aparelho e devolve o que mudou na conta desde a última vez:

```json
{
  "cursor": "1824",
  "mudancas": [
    {
      "colecao": "disciplinas",
      "id": "3f1c…",
      "versaoBase": 3,
      "alteradoEm": 1797364913123,
      "apagado": false,
      "dados": { "…": "a disciplina inteira, no formato dos esquemas" }
    }
  ],
  "metricas": [{ "dia": "2026-12-15", "evento": "simulacao_disciplina", "contagem": 4 }]
}
```

A resposta traz o resultado de cada mudança (`aplicada` com a versão nova,
`conflito` com o registro atual da conta, ou `recusada` com o motivo), os
registros alterados depois do `cursor` (até 500 por vez), o cursor novo e
`temMais` quando falta buscar.

**Versão por registro.** O servidor só aplica uma mudança se `versaoBase` for
a versão que ele tem; aí a versão sobe e o registro ganha o próximo número de
uma sequência global (`seq`), que vira o cursor. Apagar é marcar `apagado`
(lápide), para os outros aparelhos ficarem sabendo.

**Conflito: vence a edição mais recente daquele registro.** O aparelho compara
o `alteradoEm` da sua versão com o da versão da conta. Se a dele for mais
nova, reenvia em cima da versão atual; se não, adota a da conta. Empate fica
com a conta. O servidor limita `alteradoEm` a no máximo 5 minutos no futuro,
para um relógio errado não ganhar sempre.

**Quando sincroniza (sem polling).** Ao abrir o app, 2 segundos depois da
última edição, ao voltar para a aba e quando a internet volta. Em caso de
falha, espera 2, 4, 8… segundos, até 5 minutos. Sem internet, não tenta.

**Fila local.** As edições entram numa tabela de pendências no IndexedDB,
uma por registro (várias edições seguidas do mesmo registro viram uma só
mudança). Nada se perde se o app fechar antes de sincronizar.

**Segurança.**

- A conta vem sempre da sessão, nunca do corpo do pedido.
- Toda consulta roda numa transação que fixa a conta (`app.usuario_id`), e o
  RLS do Postgres só deixa ver e gravar linhas dessa conta: mesmo uma consulta
  esquecida sem `WHERE usuario_id` não vaza dados de outra pessoa.
- Cada registro é validado no servidor por um JSON Schema gerado dos esquemas
  Zod (contrato único com o app), com limite de 64 KB por registro, de
  quantidade por coleção (os mesmos do backup) e de 5 MB por conta.
- No máximo 100 mudanças e 1 MiB por chamada; limite de chamadas por conta.
- Testes automáticos "a conta A não lê nem altera a conta B" em cada rota.

**Métricas** vão na mesma chamada, já somadas por dia e por evento, de uma
lista fechada de eventos. O servidor soma em `metricas_diarias` sem guardar
quem mandou (ADR 0009).

**Integridade entre registros** (disciplina → período, cenário → disciplina) é
conferida no aparelho: o servidor recebe cada registro sozinho e não sabe a
ordem em que chegam. O app mostra um registro órfão em "Sem período" em vez de
perder o dado.

## Alternativas descartadas

- **Documento único (como na v1):** cada edição reenvia tudo, e dois aparelhos
  se sobrescrevem.
- **CRDT (Automerge, Yjs):** junta edições campo a campo, mas é pesado e
  complexo para dados que uma pessoa edita sozinha, em geral num aparelho por vez.
- **Supabase Realtime ou Data API direto do app:** a Data API fica desligada
  (ADR 0003).
- **Replicache, Zero, ElectricSQL:** serviço externo, custo ou complexidade.
- **Chamadas separadas para enviar e para buscar:** dobraria as chamadas no
  plano gratuito.

## Consequências

- Uma sessão típica gasta de 3 a 6 chamadas, como estimado no ADR 0003.
- Se dois aparelhos editarem a mesma disciplina sem internet, a edição mais
  recente da disciplina inteira vence. Aceitável para o MVP; se incomodar, dá
  para juntar avaliações por id dentro da disciplina.
- As lápides ficam guardadas. Se um dia forem limpas, quem estiver com um
  cursor muito antigo baixa tudo de novo (o servidor avisa com `recomecar`).
- Custo: R$ 0. Nenhuma dependência nova no app; no Go, um validador de JSON
  Schema.
