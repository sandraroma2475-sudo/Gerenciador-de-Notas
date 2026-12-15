import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  aulasPorDia,
  aulasPorSemana,
  type BlocoDeAula,
  calcularFaltas,
  contarAulasNoPeriodo,
  mediaPonderada,
} from '../src/index.ts';

describe('calcularFaltas', () => {
  it('limite com 70% de presença: 60 aulas permitem 18 faltas', () => {
    expect(calcularFaltas({ totalAulas: 60 })).toEqual({
      totalAulas: 60,
      presencaMinima: 0.7,
      limiteDeFaltas: 18,
      faltas: null,
      faltasRestantes: null,
      presencaPrevista: null,
      situacao: 'sem_registro',
    });
  });

  it('situação conforme as faltas registradas', () => {
    expect(calcularFaltas({ totalAulas: 60, faltas: 10 })).toMatchObject({
      faltasRestantes: 8,
      situacao: 'dentro_do_limite',
    });
    expect(calcularFaltas({ totalAulas: 60, faltas: 18 }).situacao).toBe('no_limite');
    expect(calcularFaltas({ totalAulas: 60, faltas: 19 })).toMatchObject({
      faltasRestantes: 0,
      situacao: 'acima_do_limite',
    });
    expect(calcularFaltas({ totalAulas: 60, faltas: 3 }).presencaPrevista).toBeCloseTo(0.95, 12);
  });

  it('presença mínima ajustável', () => {
    expect(calcularFaltas({ totalAulas: 30, presencaMinima: 0.75 }).limiteDeFaltas).toBe(7);
    expect(calcularFaltas({ totalAulas: 0 }).limiteDeFaltas).toBe(0);
  });

  it('o limite é o maior número de faltas que mantém a presença mínima', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 300 }),
        fc.integer({ min: 50, max: 100 }).map((p) => p / 100),
        (total, minima) => {
          const { limiteDeFaltas } = calcularFaltas({ totalAulas: total, presencaMinima: minima });
          expect((total - limiteDeFaltas) / total).toBeGreaterThanOrEqual(minima - 1e-9);
          if (limiteDeFaltas < total) expect((total - limiteDeFaltas - 1) / total).toBeLessThan(minima);
        },
      ),
    );
  });
});

describe('grade e contagem de aulas', () => {
  const grade: BlocoDeAula[] = [
    { dia: 'seg', inicio: '08:00', fim: '09:40' },
    { dia: 'seg', inicio: '09:50', fim: '11:30' },
    { dia: 'qua', inicio: '14:00', fim: '15:40' },
    { dia: 'sex', inicio: '10:00', fim: '11:40', ativa: false },
    { dia: 'ter', inicio: '25:00', fim: '26:00' },
  ];

  it('conta blocos ativos e válidos; aula dupla pode contar como uma', () => {
    expect(aulasPorSemana(grade)).toBe(3);
    expect(aulasPorSemana(grade, { blocosConsecutivosContamComoUma: true })).toBe(2);
    expect(aulasPorDia(grade)).toMatchObject({ seg: 2, ter: 0, qua: 1, sex: 0 });
  });

  it('soma as aulas do período, pulando datas sem aula', () => {
    // 22/02/2027 é segunda-feira.
    const semana = { inicio: '2027-02-22', fim: '2027-02-28' };
    expect(contarAulasNoPeriodo(grade, semana)).toBe(3);
    expect(contarAulasNoPeriodo(grade, { ...semana, datasSemAula: ['2027-02-24'] })).toBe(2);
    expect(contarAulasNoPeriodo(grade, { inicio: '2027-02-22', fim: '2027-03-07' })).toBe(6);
  });

  it('datas inválidas devolvem null', () => {
    expect(contarAulasNoPeriodo(grade, { inicio: '2027-02-29', fim: '2027-03-07' })).toBeNull();
    expect(contarAulasNoPeriodo(grade, { inicio: '2027-03-07', fim: '2027-02-22' })).toBeNull();
    expect(contarAulasNoPeriodo(grade, { inicio: '22/02/2027', fim: '2027-03-07' })).toBeNull();
    expect(contarAulasNoPeriodo(grade, { inicio: '2027-01-01', fim: '2030-01-01' })).toBeNull();
  });
});

describe('média ponderada por créditos', () => {
  const historico = [
    { media: 7, creditos: 4 },
    { media: 3, creditos: 2, reprovada: true },
    { media: 9, creditos: 2 },
    { media: null, creditos: 4 },
    { media: 10, creditos: 0 },
  ];

  it('média "suja" inclui reprovações', () => {
    expect(mediaPonderada(historico)).toEqual({ media: 6.5, creditos: 8, disciplinas: 3 });
  });

  it('média "limpa" exclui reprovações', () => {
    expect(mediaPonderada(historico, { incluirReprovadas: false }).media).toBeCloseTo(23 / 3, 12);
  });

  it('sem itens válidos não há média', () => {
    expect(mediaPonderada([])).toEqual({ media: null, creditos: 0, disciplinas: 0 });
  });
});
