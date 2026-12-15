# 0007. Histórico em PDF lido só no aparelho

- Status: aceita
- Data: 2026-12-13

## Contexto

Subir o histórico escolar é o caminho recomendado para configurar o perfil: as
disciplinas aparecem nele assim que a matrícula é feita, mesmo sem notas. Mas o
PDF tem nome, número USP e o histórico completo da pessoa: é dado pessoal
sensível para o contexto (LGPD).

## Decisão

- O PDF é lido **no próprio aparelho**, com pdf.js ≥ 4.2.67 (corrige a falha
  CVE-2024-4367), `isEvalSupported: false`, dentro de um Web Worker com tempo
  limite.
- **O arquivo nunca vai para o servidor.** Só as disciplinas e notas extraídas,
  depois de a pessoa conferir numa prévia, são salvas na conta.
- O número USP e o nome que aparecem no PDF **não são lidos nem guardados**.
- Aviso na tela antes do envio, com o texto da autora: não captamos número USP
  nem outros dados do histórico; o arquivo é descartado depois de lido; as
  notas servem só para o uso da própria pessoa.

## Alternativas descartadas

- **Ler o PDF no servidor:** o documento inteiro passaria pela rede e pelos logs.
- **OCR ou IA para ler o PDF:** custo, erro e mais um terceiro vendo o histórico.

## Consequências

- O leitor depende do layout do histórico do Júpiter, que precisa ser conferido
  com históricos reais, com consentimento e anonimizados (a verificar na Fase 2).
- Quem não quiser subir o PDF sempre pode montar o semestre pelo catálogo ou do zero.
