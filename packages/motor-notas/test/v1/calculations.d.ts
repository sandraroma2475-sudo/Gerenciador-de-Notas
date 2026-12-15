// Tipos mínimos do código da v1 (calculations.js), só para os testes de paridade.

export interface AvaliacaoV1 {
  id: string;
  nome: string;
  tipo?: string;
  nota: number | null;
  nota_maxima?: number;
  peso: number;
  salva?: boolean;
}

export interface ResultadoV1 {
  media: number | null;
  detalhamento: {
    passos: string[];
    avaliacoesConsideradas?: { nome: string }[];
    avaliacoesDescartadas?: { nome: string }[];
  };
}

export interface OpcoesV1 {
  discardLowerAtividade?: boolean | number;
  missingAsZero?: boolean;
}

export function calcMedia(avaliacoes: AvaliacaoV1[], escala?: number, options?: OpcoesV1): ResultadoV1;

export function calcMediaPorTipo(
  avaliacoes: AvaliacaoV1[],
  escala?: number,
  config?: OpcoesV1 & { modo_calculo?: string; pesos_por_tipo?: Record<string, number> },
): ResultadoV1;

export interface NotaNecessariaV1 {
  notaNecessaria: number | null;
  notaNecessariaReal?: number;
  viavel: boolean;
  status?: 'ja_atingido' | 'impossivel' | 'viavel';
}

export function calcNotaNecessaria(
  avaliacoes: AvaliacaoV1[],
  targetMedia: number,
  itemId: string,
  escala?: number,
  options?: OpcoesV1,
  calcFunction?: ((avaliacoes: AvaliacaoV1[], escala: number, options: OpcoesV1) => ResultadoV1) | null,
): NotaNecessariaV1;

export function arredondar(valor: number | null, decimais?: number): number | null;

export function verificarAprovacao(
  media: number | null,
  regra: { limite: number; tipo: string },
): 'aprovado' | 'alerta' | 'reprovado' | 'indefinido';
