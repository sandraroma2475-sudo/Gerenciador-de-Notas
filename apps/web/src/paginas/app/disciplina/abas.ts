/** Abas da página da disciplina, também usadas na URL (?aba=criterio). */
export const ABAS_DA_DISCIPLINA = ['notas', 'criterio', 'calculo'] as const;

export type AbaDaDisciplina = (typeof ABAS_DA_DISCIPLINA)[number];

export function lerAba(valor: unknown): AbaDaDisciplina | undefined {
  return ABAS_DA_DISCIPLINA.find((aba) => aba === valor);
}
