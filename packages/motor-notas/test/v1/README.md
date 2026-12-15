# Oráculo da v1

Cópias literais do código de cálculo da v1 (site antigo, React + Vite), usadas
**só** como referência nos testes de paridade (`../paridade-v1.test.ts`).
Não importe nada daqui no app.

| Arquivo               | Origem na v1                                     | SHA-256 do original                                                |
| --------------------- | ------------------------------------------------ | ------------------------------------------------------------------ |
| `calculations.js`     | `src/utils/calculations.js`                      | `53b7e9891a64b68d12e03accf10ced23eee2a352bbe424c2bb0a42c11fc172bf` |
| `formulaEvaluator.js` | `src/utils/formulaEvaluator.js`                  | `6554b568b2c0524c7ef99b5ea70955ebed0cfb79407e99b12059194385f8172d` |
| `numberUtils.js`      | `src/utils/numberUtils.js`                       | `746534e40595e4ff37890877e6fd2973aaa33bf4a824c40af2e1eb9eb48cc27b` |
| `app-excerpts.js`     | `src/App.jsx`, linhas 261-300, 302-373 e 375-439 | (trechos, ver cabeçalho do arquivo)                                |

Os arquivos `.d.ts` só descrevem os tipos para o TypeScript. As diferenças
intencionais entre a v1 e a v2 estão em `docs/adr/0005-motor-de-notas.md`.
