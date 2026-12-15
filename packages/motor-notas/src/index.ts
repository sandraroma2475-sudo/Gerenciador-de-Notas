/**
 * Motor de notas do Gerenciador Acadêmico.
 *
 * Funções puras e sem dependências: média (ponderada, por tipo, por fórmula e
 * composta), detalhamento, situação, nota necessária, mapa de aprovação,
 * média ponderada por créditos e simulador de faltas.
 */

export { descreverPasso, formatarNumero } from './detalhamento.ts';
export {
  aulasPorDia,
  aulasPorSemana,
  type BlocoDeAula,
  calcularFaltas,
  contarAulasNoPeriodo,
  DIAS_DA_SEMANA,
  type DiaDaSemana,
  type EntradaFaltas,
  type OpcoesContagem,
  type PeriodoLetivo,
  PRESENCA_MINIMA_PADRAO,
  type ResultadoFaltas,
  type SituacaoFaltas,
} from './faltas.ts';
export {
  chaveDeNome,
  compilarFormula,
  type FormulaCompilada,
  FUNCOES_DISPONIVEIS,
  LIMITES_FORMULA,
  validarFormula,
} from './formula/index.ts';
export { calcularMedia, calcularParcial, type OpcoesCalculo } from './media.ts';
export {
  type CelulaMapa,
  calcularNotaNecessaria,
  comNotas,
  type MapaDeAprovacao,
  mapaDeAprovacao,
  type OpcoesNotaNecessaria,
  type ResultadoNotaNecessaria,
  type StatusNotaNecessaria,
} from './nota-necessaria.ts';
export { arredondar, arredondarParaCima, chaveDoTipo, normalizarTexto } from './numeros.ts';
export {
  type ItemPonderada,
  mediaPonderada,
  type OpcoesPonderada,
  type ResultadoPonderada,
} from './ponderada-geral.ts';
export { classificarSituacao, MARGEM_ATENCAO_PADRAO } from './situacao.ts';
export type * from './tipos.ts';
export { GRUPOS_PADRAO, montarVariaveis, type VariavelDaDisciplina } from './variaveis.ts';
