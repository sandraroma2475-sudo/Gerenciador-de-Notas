/**
 * Simulador de faltas.
 *
 * A presença mínima padrão de 70% vem da Resolução USP 3745/1990 e ainda está
 * marcada como "a verificar" (ver docs/adr/0005). Quem usa pode mudar.
 */

export const PRESENCA_MINIMA_PADRAO = 0.7;

export type DiaDaSemana = 'dom' | 'seg' | 'ter' | 'qua' | 'qui' | 'sex' | 'sab';

/** Ordem de `Date.prototype.getUTCDay()`: 0 = domingo. */
export const DIAS_DA_SEMANA: readonly DiaDaSemana[] = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'];

/** Um horário da grade: uma aula de uma disciplina em um dia da semana. */
export interface BlocoDeAula {
  readonly dia: DiaDaSemana;
  /** "HH:MM" */
  readonly inicio: string;
  /** "HH:MM" */
  readonly fim: string;
  /** `false`: a aula não acontece (ex.: turma de laboratório que não é a sua). */
  readonly ativa?: boolean | undefined;
}

export interface OpcoesContagem {
  /**
   * Aula dupla: blocos seguidos da mesma disciplina no mesmo dia (intervalo de
   * até 20 minutos) contam como uma aula só. Padrão: `false`, cada bloco conta.
   * Como a USP conta a aula dupla está "a verificar".
   */
  readonly blocosConsecutivosContamComoUma?: boolean;
}

const INTERVALO_MAXIMO_ENTRE_BLOCOS_MIN = 20;
const HORARIO = /^([01]\d|2[0-3]):([0-5]\d)$/;

function minutos(horario: string): number | null {
  const partes = HORARIO.exec(horario);
  if (!partes) return null;
  return Number(partes[1]) * 60 + Number(partes[2]);
}

/** Quantas aulas por dia da semana a grade tem, já juntando aulas duplas se pedido. */
export function aulasPorDia(
  blocos: readonly BlocoDeAula[],
  opcoes: OpcoesContagem = {},
): Readonly<Record<DiaDaSemana, number>> {
  const contagem: Record<DiaDaSemana, number> = { dom: 0, seg: 0, ter: 0, qua: 0, qui: 0, sex: 0, sab: 0 };
  for (const dia of DIAS_DA_SEMANA) {
    const doDia = blocos
      .filter((b) => b.dia === dia && b.ativa !== false)
      .map((b) => ({ inicio: minutos(b.inicio), fim: minutos(b.fim) }))
      .filter((b): b is { inicio: number; fim: number } => b.inicio !== null && b.fim !== null && b.fim > b.inicio)
      .sort((a, b) => a.inicio - b.inicio);
    if (!opcoes.blocosConsecutivosContamComoUma) {
      contagem[dia] = doDia.length;
      continue;
    }
    let aulas = 0;
    let fimAnterior = Number.NEGATIVE_INFINITY;
    for (const bloco of doDia) {
      if (bloco.inicio - fimAnterior > INTERVALO_MAXIMO_ENTRE_BLOCOS_MIN) aulas += 1;
      fimAnterior = Math.max(fimAnterior, bloco.fim);
    }
    contagem[dia] = aulas;
  }
  return contagem;
}

export function aulasPorSemana(blocos: readonly BlocoDeAula[], opcoes: OpcoesContagem = {}): number {
  return Object.values(aulasPorDia(blocos, opcoes)).reduce((a, b) => a + b, 0);
}

const DATA = /^(\d{4})-(\d{2})-(\d{2})$/;

/** "AAAA-MM-DD" → dias desde 1970-01-01 (UTC), ou `null` se a data não existir. */
function diaJuliano(data: string): number | null {
  const partes = DATA.exec(data);
  if (!partes) return null;
  const [ano, mes, dia] = [Number(partes[1]), Number(partes[2]), Number(partes[3])];
  const instante = Date.UTC(ano, mes - 1, dia);
  const conferida = new Date(instante);
  if (conferida.getUTCFullYear() !== ano || conferida.getUTCMonth() !== mes - 1 || conferida.getUTCDate() !== dia) {
    return null;
  }
  return instante / 86_400_000;
}

export interface PeriodoLetivo {
  /** Primeiro dia de aula, "AAAA-MM-DD". */
  readonly inicio: string;
  /** Último dia de aula, "AAAA-MM-DD". */
  readonly fim: string;
  /** Feriados, semanas sem aula e outras datas sem aula, "AAAA-MM-DD". */
  readonly datasSemAula?: readonly string[];
}

/** Máximo de dias percorridos (cerca de 2 anos), contra períodos absurdos. */
const DIAS_MAXIMOS = 800;

/**
 * Total de aulas previstas no período: percorre os dias e soma as aulas da
 * grade de cada dia da semana, pulando as datas sem aula.
 * Devolve `null` se as datas forem inválidas.
 */
export function contarAulasNoPeriodo(
  blocos: readonly BlocoDeAula[],
  periodo: PeriodoLetivo,
  opcoes: OpcoesContagem = {},
): number | null {
  const inicio = diaJuliano(periodo.inicio);
  const fim = diaJuliano(periodo.fim);
  if (inicio === null || fim === null || fim < inicio || fim - inicio > DIAS_MAXIMOS) return null;
  const semAula = new Set((periodo.datasSemAula ?? []).map(diaJuliano).filter((d): d is number => d !== null));
  const porDia = aulasPorDia(blocos, opcoes);
  let total = 0;
  for (let dia = inicio; dia <= fim; dia += 1) {
    if (semAula.has(dia)) continue;
    const semana = DIAS_DA_SEMANA[new Date(dia * 86_400_000).getUTCDay()] as DiaDaSemana;
    total += porDia[semana];
  }
  return total;
}

export interface EntradaFaltas {
  /** Aulas previstas no período (ex.: de `contarAulasNoPeriodo`). */
  readonly totalAulas: number;
  /** Faltas já tidas. Opcional: sem ele, mostra só o limite. */
  readonly faltas?: number | null | undefined;
  /** Fração mínima de presença. Padrão: 0,7. */
  readonly presencaMinima?: number | undefined;
}

export type SituacaoFaltas = 'sem_registro' | 'dentro_do_limite' | 'no_limite' | 'acima_do_limite';

export interface ResultadoFaltas {
  readonly totalAulas: number;
  readonly presencaMinima: number;
  /** Quantas faltas cabem sem passar do limite de presença. */
  readonly limiteDeFaltas: number;
  readonly faltas: number | null;
  /** Quantas faltas ainda cabem. `null` sem faltas registradas. */
  readonly faltasRestantes: number | null;
  /** Presença se não houver mais faltas: (total − faltas) / total. */
  readonly presencaPrevista: number | null;
  readonly situacao: SituacaoFaltas;
}

export function calcularFaltas(entrada: EntradaFaltas): ResultadoFaltas {
  const totalAulas = Number.isFinite(entrada.totalAulas) ? Math.max(0, Math.trunc(entrada.totalAulas)) : 0;
  const presencaMinima = Math.min(1, Math.max(0, entrada.presencaMinima ?? PRESENCA_MINIMA_PADRAO));
  // Maior k com (total − k) / total ≥ mínimo. A tolerância evita 60 × 0,3 = 17,999…
  const limiteDeFaltas = Math.max(0, Math.floor(totalAulas * (1 - presencaMinima) + 1e-9));

  const faltasInformadas = entrada.faltas;
  if (faltasInformadas === null || faltasInformadas === undefined || !Number.isFinite(faltasInformadas)) {
    return {
      totalAulas,
      presencaMinima,
      limiteDeFaltas,
      faltas: null,
      faltasRestantes: null,
      presencaPrevista: null,
      situacao: 'sem_registro',
    };
  }

  const faltas = Math.max(0, Math.trunc(faltasInformadas));
  const faltasRestantes = Math.max(0, limiteDeFaltas - faltas);
  const presencaPrevista = totalAulas > 0 ? Math.max(0, totalAulas - faltas) / totalAulas : null;
  const situacao: SituacaoFaltas =
    faltas > limiteDeFaltas ? 'acima_do_limite' : faltas === limiteDeFaltas ? 'no_limite' : 'dentro_do_limite';
  return { totalAulas, presencaMinima, limiteDeFaltas, faltas, faltasRestantes, presencaPrevista, situacao };
}
