import type { DisciplinaDados } from '@gerenciador/esquemas';
import { calcularMedia, mediaPonderada, type ResultadoMedia, type ResultadoPonderada } from '@gerenciador/motor-notas';

/**
 * Créditos que pesam na média ponderada: só os créditos-aula. Crédito-aula e
 * crédito-trabalho são unidades diferentes (15 horas de aula contra 30 horas
 * de atividade fora da sala) e não se somam (informado pela autora em
 * 17/12/2026; conferir com um histórico real do Júpiter). Disciplina só com
 * créditos-trabalho (TCC, estágio) fica fora da média: a verificar.
 * Na v1 havia um número só, que a migração põe em créditos-aula.
 */
export function creditosDaPonderada(disciplina: DisciplinaDados): number {
  return disciplina.creditos.aula;
}

/** Quantas avaliações ativas ainda estão sem nota (inclusive nos componentes). */
export function avaliacoesSemNota(disciplina: DisciplinaDados): number {
  const todas = [...disciplina.avaliacoes, ...(disciplina.componentes ?? []).flatMap((c) => c.avaliacoes)];
  return todas.filter((a) => a.ativa !== false && a.nota === null).length;
}

export interface ResumoDaDisciplina {
  readonly resultado: ResultadoMedia;
  readonly semNota: number;
}

export function resumirDisciplina(disciplina: DisciplinaDados): ResumoDaDisciplina {
  return { resultado: calcularMedia(disciplina, { detalhar: false }), semNota: avaliacoesSemNota(disciplina) };
}

/**
 * Média ponderada por créditos das disciplinas que já têm média (a "suja", com
 * reprovações, como a da Pró-Reitoria de Graduação).
 */
export function ponderadaDe(disciplinas: readonly DisciplinaDados[]): ResultadoPonderada {
  return mediaPonderada(
    disciplinas.map((d) => {
      const resultado = calcularMedia(d, { detalhar: false });
      return {
        media: resultado.mediaArredondada,
        creditos: creditosDaPonderada(d),
        reprovada: resultado.situacao === 'reprovado',
      };
    }),
  );
}
