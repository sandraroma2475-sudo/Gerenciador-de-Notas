// Tipos mínimos dos trechos de App.jsx da v1, só para os testes de paridade.
import type { AvaliacaoV1 } from './calculations.js';
import type { FormulaV1 } from './formulaEvaluator.js';

export interface ConfigV1 {
  escala?: number;
  regra_aprovacao?: { limite: number; tipo: string };
  arredondamento_decimais?: number;
  descartar_menor_atividades?: boolean | number;
  missing_as_zero?: boolean;
  modo_calculo?: 'padrao' | 'por_tipo' | 'personalizado';
  pesos_por_tipo?: Record<string, number>;
  formula_personalizada?: FormulaV1;
  peso_subdisciplinas?: number;
  peso_provas_gerais?: number;
}

export interface DisciplinaV1 {
  id: string;
  nome: string;
  creditos?: number;
  tipo_disciplina?: 'anual';
  config?: ConfigV1;
  avaliacoes?: AvaliacaoV1[];
  subdisciplinas?: {
    id: string;
    nome: string;
    creditos: number;
    config?: { descartar_menor_atividades?: boolean | number };
    avaliacoes?: AvaliacaoV1[];
  }[];
  provas_integradoras?: { id: string; nome: string; nota: number | null; nota_maxima?: number }[];
}

export interface DisciplinaCalculadaV1 extends DisciplinaV1 {
  mediaAtual: number | null;
  status: 'aprovado' | 'alerta' | 'reprovado' | 'indefinido' | 'pendente' | 'erro';
}

export function calcularMediasDisciplinas(disciplinas: DisciplinaV1[]): DisciplinaCalculadaV1[];

export function calcularMediaDisciplinaAnual(disciplina: DisciplinaV1): DisciplinaCalculadaV1;

export function calculateOverviewStats(
  semestres: { disciplinas: { mediaAtual: number | null; creditos?: number }[] }[],
): {
  mediaGeral: number | null;
  totalCreditos: number;
};
