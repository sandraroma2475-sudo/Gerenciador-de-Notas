import type { Avaliacao, Componente, Criterio, DisciplinaCalculo, Estrategia } from '../src/index.ts';

/** Avaliação com padrões curtos para os testes: tipo Prova, peso 1. */
export function av(id: string, nota: number | null, extra: Partial<Avaliacao> = {}): Avaliacao {
  return { id, nome: id, tipo: 'Prova', nota, peso: 1, ...extra };
}

export function criterio(estrategia: Estrategia, extra: Partial<Criterio> = {}): Criterio {
  return { escala: 10, notaMinima: 5, casasDecimais: 2, estrategia, ...extra };
}

export function disciplina(
  avaliacoes: Avaliacao[],
  estrategia: Estrategia = { tipo: 'ponderada' },
  extra: Partial<Criterio> = {},
  componentes?: Componente[],
): DisciplinaCalculo {
  return {
    criterio: criterio(estrategia, extra),
    avaliacoes,
    ...(componentes === undefined ? {} : { componentes }),
  };
}
