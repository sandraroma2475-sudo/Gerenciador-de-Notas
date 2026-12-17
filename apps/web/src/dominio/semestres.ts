import type { PeriodoDados } from '@gerenciador/esquemas';

export type TipoDePeriodo = PeriodoDados['tipo'];

export const TIPOS_DE_PERIODO: readonly { readonly valor: TipoDePeriodo; readonly rotulo: string }[] = [
  { valor: 'primeiro_semestre', rotulo: '1º semestre' },
  { valor: 'segundo_semestre', rotulo: '2º semestre' },
  { valor: 'anual', rotulo: 'Anual' },
  { valor: 'outro', rotulo: 'Outro período' },
];

const ORDEM: Record<TipoDePeriodo, number> = { primeiro_semestre: 1, anual: 2, segundo_semestre: 3, outro: 4 };

/** "1º semestre de 2026", "Anual de 2025" ou o rótulo que a pessoa deu. */
export function rotuloDoPeriodo(periodo: PeriodoDados): string {
  if (periodo.rotulo) return periodo.rotulo;
  switch (periodo.tipo) {
    case 'primeiro_semestre':
      return `1º semestre de ${periodo.ano}`;
    case 'segundo_semestre':
      return `2º semestre de ${periodo.ano}`;
    case 'anual':
      return `Anual de ${periodo.ano}`;
    case 'outro':
      return `Período de ${periodo.ano}`;
  }
}

/** Do mais antigo para o mais recente. */
export function compararPeriodos(a: PeriodoDados, b: PeriodoDados): number {
  return a.ano - b.ano || ORDEM[a.tipo] - ORDEM[b.tipo] || a.id.localeCompare(b.id);
}

/**
 * Semestre do calendário em que a data cai: janeiro a julho é o 1º, agosto a
 * dezembro é o 2º. Aproximado: o calendário exato da USP muda a cada ano.
 */
export function semestreDaData(data: Date): {
  readonly ano: number;
  readonly tipo: 'primeiro_semestre' | 'segundo_semestre';
} {
  return { ano: data.getFullYear(), tipo: data.getMonth() <= 6 ? 'primeiro_semestre' : 'segundo_semestre' };
}

/**
 * Semestre que a tela de início mostra primeiro: o da data de hoje, se existir;
 * senão, o mais recente que não seja planejado; senão, o mais recente de todos.
 */
export function periodoInicial(periodos: readonly PeriodoDados[], hoje: Date): PeriodoDados | undefined {
  const atual = semestreDaData(hoje);
  const doCalendario = periodos.find((p) => p.ano === atual.ano && (p.tipo === atual.tipo || p.tipo === 'anual'));
  if (doCalendario) return doCalendario;
  const ordenados = [...periodos].sort(compararPeriodos);
  return ordenados.filter((p) => !p.planejado).at(-1) ?? ordenados.at(-1);
}

/** Já existe um semestre com o mesmo ano e tipo? ("Outro período" pode repetir.) */
export function periodoRepetido(
  periodos: readonly PeriodoDados[],
  ano: number,
  tipo: TipoDePeriodo,
  ignorarId?: string,
): boolean {
  if (tipo === 'outro') return false;
  return periodos.some((p) => p.id !== ignorarId && p.ano === ano && p.tipo === tipo);
}
