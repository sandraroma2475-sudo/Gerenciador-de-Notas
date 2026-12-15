import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  type Avaliacao,
  arredondar,
  calcularMedia,
  calcularNotaNecessaria,
  comNotas,
  type DisciplinaCalculo,
  type Estrategia,
  mapaDeAprovacao,
} from '../src/index.ts';
import { av, disciplina } from './ajuda.ts';

describe('nota necessária', () => {
  it('acha a menor nota que leva à meta', () => {
    const r = calcularNotaNecessaria(disciplina([av('P1', 4), av('P2', null)]), { alvos: ['P2'] });
    expect(r).toEqual({ status: 'possivel', meta: 5, notas: { P2: 6 }, mediaResultante: 5 });
  });

  it('por padrão exige a média sem arredondar; "arredondada" segue a regra da situação', () => {
    const d = disciplina([av('P1', 4.99), av('P2', null)]);
    expect(calcularNotaNecessaria(d, { alvos: ['P2'] }).notas.P2).toBe(5.01);
    expect(calcularNotaNecessaria(d, { alvos: ['P2'], comparar: 'arredondada' }).notas.P2).toBe(5);
  });

  it('meta já atingida, impossível e indefinida', () => {
    expect(
      calcularNotaNecessaria(disciplina([av('P1', 10, { peso: 9 }), av('P2', null)]), { alvos: ['P2'] }).status,
    ).toBe('ja_atingida');
    const impossivel = calcularNotaNecessaria(disciplina([av('P1', 0, { peso: 9 }), av('P2', null)]), {
      alvos: ['P2'],
    });
    expect(impossivel.status).toBe('impossivel');
    expect(impossivel.notas).toEqual({ P2: 10 });
    expect(impossivel.mediaResultante).toBe(1);
    expect(calcularNotaNecessaria(disciplina([av('P1', 1)]), { alvos: [] }).motivo).toBe('sem_alvos');
    expect(calcularNotaNecessaria(disciplina([av('P1', 1)]), { alvos: ['X'] }).motivo).toBe('alvo_inexistente');
    const formulaQuebrada = disciplina([av('P1', null)], { tipo: 'formula', expressao: 'P1 +' });
    expect(calcularNotaNecessaria(formulaQuebrada, { alvos: ['P1'] }).motivo).toBe('media_indefinida');
  });

  it('vários alvos recebem a mesma proporção da nota máxima', () => {
    const r = calcularNotaNecessaria(disciplina([av('P1', 2), av('P2', null), av('P3', null)]), {
      alvos: ['P2', 'P3'],
    });
    expect(r.notas).toEqual({ P2: 6.5, P3: 6.5 });
    const escalas = calcularNotaNecessaria(
      disciplina([av('P1', 2), av('P2', null), av('R1', null, { notaMaxima: 20 })]),
      { alvos: ['P2', 'R1'] },
    );
    expect(escalas.notas).toEqual({ P2: 6.5, R1: 13 });
  });

  it('meta personalizada', () => {
    const r = calcularNotaNecessaria(disciplina([av('P1', 6), av('P2', null)]), { alvos: ['P2'], meta: 7 });
    expect(r.notas.P2).toBe(8);
  });

  it('fórmula com degrau: acha o menor valor mesmo quando a média não é monótona', () => {
    // Com P1 entre 4 e 5 a média é P1 + 1; a partir de 5 vira 0.
    const d = disciplina([av('P1', null)], { tipo: 'formula', expressao: 'se(P1 >= 5; 0; P1 + 1)' });
    expect(calcularNotaNecessaria(d, { alvos: ['P1'] }).notas.P1).toBe(4);
  });

  it('funciona com alvos dentro de componentes', () => {
    const d = disciplina([av('PI1', 5)], { tipo: 'composta', pesoComponentes: 50, pesoGerais: 50 }, {}, [
      { id: 'c', nome: 'c', creditos: 4, estrategia: { tipo: 'ponderada' }, avaliacoes: [av('c1', 3), av('c2', null)] },
    ]);
    // componentes: (3 + x)/2; final: ((3 + x)/2 + 5)/2 >= 5 → x >= 7
    expect(calcularNotaNecessaria(d, { alvos: ['c2'] }).notas.c2).toBe(7);
  });
});

describe('nota necessária: propriedades', () => {
  const arbAvaliacoes = fc.array(
    fc.record({
      nota: fc.option(
        fc.integer({ min: 0, max: 1000 }).map((k) => k / 100),
        { nil: null },
      ),
      peso: fc.integer({ min: 1, max: 40 }).map((k) => k / 10),
      tipo: fc.constantFrom('Prova', 'Atividade'),
      notaMaxima: fc.constantFrom(10, 10, 20),
    }),
    { minLength: 1, maxLength: 8 },
  );
  const arbEstrategia: fc.Arbitrary<Estrategia> = fc.oneof(
    fc.constant<Estrategia>({ tipo: 'ponderada' }),
    fc.constant<Estrategia>({ tipo: 'ponderada', faltanteComoZero: true }),
    fc.constant<Estrategia>({ tipo: 'ponderada', descartarMenores: { quantidade: 1, tipos: ['Atividade'] } }),
    fc.constant<Estrategia>({ tipo: 'porTipo', pesosPorTipo: { Prova: 7, Atividade: 3 } }),
    fc.constant<Estrategia>({ tipo: 'formula', expressao: 'se(P >= 5; 0,7 * P + 0,3 * E; min(P; E))' }),
  );

  const montar = (itens: { nota: number | null; peso: number; tipo: string; notaMaxima: number }[]): Avaliacao[] =>
    itens.map((item, i) =>
      av(`a${i}`, item.nota === null ? null : Math.min(item.nota * (item.notaMaxima / 10), item.notaMaxima), item),
    );

  const atinge = (d: DisciplinaCalculo, meta: number) => {
    const media = calcularMedia(d, { detalhar: false }).media;
    return media !== null && media >= meta - 1e-9;
  };

  it('a nota encontrada atinge a meta e 0,01 a menos não atinge', () => {
    fc.assert(
      fc.property(
        arbAvaliacoes,
        arbEstrategia,
        fc.nat(),
        fc.integer({ min: 30, max: 90 }).map((k) => k / 10),
        (itens, estrategia, qual, meta) => {
          const d = disciplina(montar(itens), estrategia);
          const alvo = `a${qual % itens.length}`;
          const r = calcularNotaNecessaria(d, { alvos: [alvo], meta });
          if (r.status !== 'possivel') return;
          const nota = r.notas[alvo] as number;
          expect(atinge(comNotas(d, new Map([[alvo, nota]])), meta)).toBe(true);
          if (nota >= 0.01) {
            const menos = arredondar(nota - 0.01, 2);
            expect(atinge(comNotas(d, new Map([[alvo, menos]])), meta)).toBe(false);
          }
        },
      ),
      { numRuns: 400 },
    );
  });

  it('busca binária e busca linear concordam quando a média é monótona', () => {
    fc.assert(
      fc.property(
        arbAvaliacoes,
        fc.nat(),
        fc.integer({ min: 30, max: 90 }).map((k) => k / 10),
        (itens, qual, meta) => {
          const avaliacoes = montar(itens);
          const alvo = `a${qual % itens.length}`;
          const binaria = calcularNotaNecessaria(disciplina(avaliacoes), { alvos: [alvo], meta });
          // A mesma média escrita como fórmula força a busca linear.
          const pesoTotal = avaliacoes.reduce((soma, a) => soma + a.peso, 0);
          const termos = avaliacoes.map((a, i) => `(${a.peso} / ${pesoTotal}) * (X${i} / ${a.notaMaxima ?? 10})`);
          const comVariaveis = avaliacoes.map((a, i) => ({ ...a, variavel: `X${i}` }));
          const formula = disciplina(
            comVariaveis.map((a) => (a.nota === null && a.id !== alvo ? { ...a, nota: 0 } : a)),
            {
              tipo: 'formula',
              expressao: `10 * (${termos.join(' + ')})`,
            },
          );
          const binariaZero = calcularNotaNecessaria(
            disciplina(avaliacoes, { tipo: 'ponderada', faltanteComoZero: true }),
            { alvos: [alvo], meta },
          );
          const linear = calcularNotaNecessaria(formula, { alvos: [alvo], meta });
          expect(linear.status).toBe(binariaZero.status);
          if (linear.status === 'possivel') {
            expect(Math.abs((linear.notas[alvo] ?? 0) - (binariaZero.notas[alvo] ?? 0))).toBeLessThanOrEqual(
              0.01 + 1e-9,
            );
          }
          expect(binaria.status).not.toBe('indefinida');
        },
      ),
      { numRuns: 300 },
    );
  });
});

describe('mapa de aprovação', () => {
  it('monta a grade de cenários para duas avaliações', () => {
    const mapa = mapaDeAprovacao(disciplina([av('P1', 5), av('P2', null), av('P3', null)]), {
      eixoX: 'P2',
      eixoY: 'P3',
      divisoes: 2,
    });
    expect(mapa.valoresX).toEqual([0, 5, 10]);
    expect(mapa.celulas).toHaveLength(3);
    expect(mapa.celulas[0]?.[0]).toEqual({ media: 1.67, situacao: 'reprovado' });
    expect(mapa.celulas[1]?.[1]).toEqual({ media: 5, situacao: 'aprovado' });
    expect(mapa.celulas[2]?.[2]?.situacao).toBe('aprovado');
  });
});
