import type { Criterio, Situacao } from './tipos.ts';

/** Margem de atenção padrão (a mesma da v1: 90% da nota mínima). */
export const MARGEM_ATENCAO_PADRAO = 0.9;

/**
 * Situação da disciplina considerando só a nota (a frequência é à parte).
 * Recebe a média já arredondada, como a v1.
 */
export function classificarSituacao(
  media: number | null,
  criterio: Pick<Criterio, 'notaMinima' | 'margemAtencao'>,
): Situacao {
  if (media === null || !Number.isFinite(media)) return 'indefinido';
  if (media >= criterio.notaMinima) return 'aprovado';
  const margem = criterio.margemAtencao ?? MARGEM_ATENCAO_PADRAO;
  if (media >= margem * criterio.notaMinima) return 'atencao';
  return 'reprovado';
}
