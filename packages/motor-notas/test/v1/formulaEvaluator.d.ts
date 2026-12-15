// Tipos mínimos do código da v1 (formulaEvaluator.js), só para os testes de paridade.
import type { AvaliacaoV1, ResultadoV1 } from './calculations.js';

export interface FormulaV1 {
  tipo?: 'simples' | 'condicional';
  condicao?: string;
  formula_se_verdadeiro?: string;
  formula_se_falso?: string;
}

export function calcularMediaPersonalizada(avaliacoes: AvaliacaoV1[], config: FormulaV1): ResultadoV1;
