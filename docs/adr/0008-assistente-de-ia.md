# 0008. Assistente de IA gratuito e com escopo travado

- Status: aceita
- Data: 2026-12-13

## Contexto

Transcrever o critério que o professor publica no Moodle (pesos, provas,
fórmulas) é a parte chata. Um assistente pode montar as avaliações a partir do
texto colado. Restrições da autora: só modelo aberto ou gratuito, nada de API
paga, e o assistente não pode responder fora do assunto (gastaria cota).

## Decisão

- **Cloudflare Workers AI** no plano gratuito (10 mil "neurons" por dia), modelo
  Llama 3.1 8B. Reserva: OpenRouter gratuito (50 pedidos por dia).
- **Não é chat.** Cada pedido vira uma ação fixa, validada por esquema:
  `criar_avaliacoes`, `editar_avaliacao`, `excluir_avaliacao`, `definir_criterio`
  ou `fora_do_escopo`. Fora do escopo recebe mensagem fixa e conta na cota.
- Um turno por pedido, entrada de até 1.500 caracteres, teto baixo de saída.
- O modelo recebe só o critério da disciplina aberta; nunca dados da conta.
- Tudo passa por prévia; exclusões pedem confirmação.
- Cache por hash do texto, cota por pessoa e teto diário global.

Estimativa: ~19 neurons por pedido de texto (1.200 tokens de entrada, 400 de
saída), cerca de 500 pedidos por dia; com imagem, ~67 neurons, cerca de 150 por dia.

## Alternativas descartadas

- **API da DeepSeek:** paga e com dados guardados na China.
- **APIs pagas (OpenAI, Anthropic etc.):** contra a regra de custo zero.
- **Modelo próprio em servidor:** custo de máquina.

## Consequências

- Quando a cota do dia acaba, a tela avisa e o resto do site segue normal.
- Injeção de prompt tem efeito limitado: a saída é só dado validado, nunca código.
