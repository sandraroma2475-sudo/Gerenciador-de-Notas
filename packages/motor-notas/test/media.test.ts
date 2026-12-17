import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { type Avaliacao, type Componente, calcularMedia, classificarSituacao, descreverPasso } from '../src/index.ts';
import { av, disciplina } from './ajuda.ts';

describe('média ponderada', () => {
  it('normaliza cada nota pela nota máxima e pondera pelos pesos', () => {
    const r = calcularMedia(disciplina([av('P1', 7, { peso: 2 }), av('P2', 4, { peso: 1 })]));
    expect(r.media).toBeCloseTo(6, 12);
    expect(r.mediaArredondada).toBe(6);
    expect(r.situacao).toBe('aprovado');
    expect(r.consideradas).toEqual(['P1', 'P2']);
  });

  it('usa a nota máxima da avaliação quando informada', () => {
    const r = calcularMedia(
      disciplina([av('P1', 8, { peso: 1 }), av('L1', 15, { tipo: 'Atividade', notaMaxima: 20, peso: 1 })]),
    );
    expect(r.media).toBeCloseTo(7.75, 12);
  });

  it('sem nota fica de fora; com faltanteComoZero conta como zero', () => {
    const avaliacoes = [av('P1', 8), av('P2', null)];
    expect(calcularMedia(disciplina(avaliacoes)).media).toBe(8);
    const zero = calcularMedia(disciplina(avaliacoes, { tipo: 'ponderada', faltanteComoZero: true }));
    expect(zero.media).toBe(4);
    expect(zero.semNota).toEqual(['P2']);
  });

  it('avaliação desligada não entra no cálculo', () => {
    const r = calcularMedia(disciplina([av('P1', 8), av('P2', 2, { ativa: false })]));
    expect(r.media).toBe(8);
    expect(r.consideradas).toEqual(['P1']);
  });

  it('descarta as N menores notas dos tipos escolhidos', () => {
    const listas = [3, 7, 9].map((nota, i) => av(`L${i + 1}`, nota, { tipo: 'Atividade' }));
    const r = calcularMedia(
      disciplina(listas, { tipo: 'ponderada', descartarMenores: { quantidade: 1, tipos: ['atividade'] } }),
    );
    expect(r.media).toBe(8);
    expect(r.descartadas).toEqual(['L1']);
  });

  it('não descarta se sobraria nenhuma avaliação do tipo', () => {
    const r = calcularMedia(
      disciplina([av('L1', 3, { tipo: 'Atividade' }), av('P1', 9)], {
        tipo: 'ponderada',
        descartarMenores: { quantidade: 1, tipos: ['Atividade'] },
      }),
    );
    expect(r.descartadas).toEqual([]);
    expect(r.media).toBe(6);
  });

  it('com faltanteComoZero, a avaliação sem nota também pode ser descartada', () => {
    const listas = [
      av('L1', 8, { tipo: 'Atividade' }),
      av('L2', 6, { tipo: 'Atividade' }),
      av('L3', null, { tipo: 'Atividade' }),
    ];
    const r = calcularMedia(
      disciplina(listas, {
        tipo: 'ponderada',
        faltanteComoZero: true,
        descartarMenores: { quantidade: 1, tipos: ['Atividade'] },
      }),
    );
    expect(r.descartadas).toEqual(['L3']);
    expect(r.media).toBe(7);
  });

  it('explica por que não há média', () => {
    expect(calcularMedia(disciplina([])).motivo).toBe('sem_avaliacoes_com_nota');
    expect(calcularMedia(disciplina([av('P1', null)])).situacao).toBe('indefinido');
    expect(calcularMedia(disciplina([av('P1', 8, { peso: 0 })])).motivo).toBe('soma_dos_pesos_zero');
    expect(calcularMedia(disciplina([av('P1', 8)], { tipo: 'ponderada' }, { escala: 0 })).motivo).toBe(
      'criterio_invalido',
    );
  });
});

describe('situação', () => {
  it('usa a média arredondada: 4,995 arredonda para 5,00 e aprova', () => {
    const r = calcularMedia(disciplina([av('P1', 4.99), av('P2', 5)]));
    expect(r.media).toBeCloseTo(4.995, 12);
    expect(r.mediaArredondada).toBe(5);
    expect(r.situacao).toBe('aprovado');
  });

  it('faixa de atenção a 90% da nota mínima, ajustável', () => {
    const criterio = { notaMinima: 5 };
    expect(classificarSituacao(5, criterio)).toBe('aprovado');
    expect(classificarSituacao(4.5, criterio)).toBe('atencao');
    expect(classificarSituacao(4.49, criterio)).toBe('reprovado');
    expect(classificarSituacao(4.9, { notaMinima: 5, margemAtencao: 1 })).toBe('reprovado');
    expect(classificarSituacao(null, criterio)).toBe('indefinido');
  });
});

describe('média por tipo', () => {
  const avaliacoes: Avaliacao[] = [
    av('P1', 7),
    av('P2', 5),
    av('L1', 10, { tipo: 'Atividade' }),
    av('L2', 8, { tipo: 'atividade' }),
  ];

  it('faz a média dentro de cada tipo e combina com os pesos dos tipos', () => {
    const r = calcularMedia(disciplina(avaliacoes, { tipo: 'porTipo', pesosPorTipo: { Prova: 7, Atividade: 3 } }));
    expect(r.media).toBeCloseTo(6.9, 12);
    expect(r.mediasPorTipo?.map((m) => [m.tipo, m.media, m.pesoDoTipo])).toEqual([
      ['Prova', 6, 7],
      ['Atividade', 9, 3],
    ]);
  });

  it('tipo não listado recebe peso 1, como na v1', () => {
    const r = calcularMedia(
      disciplina([...avaliacoes, av('S1', 0, { tipo: 'Seminário' })], {
        tipo: 'porTipo',
        pesosPorTipo: { prova: 1, ATIVIDADE: 1 },
      }),
    );
    expect(r.media).toBeCloseTo(5, 12);
  });

  it('descarta dentro do tipo', () => {
    const r = calcularMedia(
      disciplina(avaliacoes, {
        tipo: 'porTipo',
        pesosPorTipo: { Prova: 1, Atividade: 1 },
        descartarMenores: { quantidade: 1, tipos: ['Atividade'] },
      }),
    );
    expect(r.descartadas).toEqual(['L2']);
    expect(r.media).toBeCloseTo(8, 12);
  });
});

describe('média por fórmula', () => {
  const avaliacoes: Avaliacao[] = [
    av('p1', 6),
    av('p2', null),
    av('p3', 8),
    av('l1', 10, { tipo: 'Atividade', peso: 1 }),
    av('l2', 7, { tipo: 'Atividade', peso: 2 }),
    av('sub', null, { variavel: 'PSUB' }),
    av('lab1', 9, { tipo: 'Laboratório' }),
  ];

  const media = (expressao: string, grupos?: Record<string, string>) =>
    calcularMedia(disciplina(avaliacoes, { tipo: 'formula', expressao, ...(grupos ? { grupos } : {}) }));

  it('P, E e T são médias ponderadas das notas lançadas', () => {
    expect(media('P').media).toBe(7);
    expect(media('E').media).toBe(8);
    expect(media('T').media).toBe(0);
  });

  it('P1, P2... seguem a posição dentro do tipo, mesmo sem nota', () => {
    expect(media('P3').media).toBe(8);
    const semNota = media('(P1 + P2) / 2');
    expect(semNota.media).toBeNull();
    expect(semNota.motivo).toBe('erro_na_formula');
    expect(semNota.erroFormula?.codigo).toBe('variavel_sem_nota');
  });

  it('variável escolhida na avaliação e grupos extras', () => {
    expect(media('se(temNota(PSUB); max(P; PSUB); P)').media).toBe(7);
    expect(media('0,8 * P + 0,2 * L', { L: 'Laboratório' }).media).toBeCloseTo(7.4, 12);
    expect(media('L1', { L: 'Laboratório' }).media).toBe(9);
  });

  it('detalha variáveis, definições e resultado', () => {
    const r = media('MP = (P1 + P3) / 2\nMP');
    expect(r.passos.map(descreverPasso)).toEqual(['P1 = 6', 'P3 = 8', 'MP = 7', 'Média: 7 (escala 10)']);
    expect(r.consideradas).toEqual(['p1', 'p3']);
  });

  it('fórmula com erro de escrita não quebra o cálculo', () => {
    const r = media('(P1 + ');
    expect(r.media).toBeNull();
    expect(r.situacao).toBe('indefinido');
    expect(r.erroFormula?.codigo).toBe('sintaxe');
  });
});

describe('composta (disciplina anual com componentes)', () => {
  const componente = (id: string, creditos: number, notas: (number | null)[]): Componente => ({
    id,
    nome: id,
    creditos,
    estrategia: { tipo: 'ponderada' },
    avaliacoes: notas.map((nota, i) => av(`${id}-${i}`, nota)),
  });
  const pis = [av('PI1', 6), av('PI2', 8)];

  it('combina componentes (por créditos) e avaliações gerais (60/40)', () => {
    const r = calcularMedia(
      disciplina(pis, { tipo: 'composta', pesoComponentes: 60, pesoGerais: 40 }, {}, [
        componente('calculo', 4, [5, 7]),
        componente('fisica', 2, [9]),
      ]),
    );
    // componentes: (6×4 + 9×2) / 6 = 7; gerais: 7; final: 7
    expect(r.media).toBeCloseTo(7, 12);
    expect(r.componentes?.map((c) => c.media)).toEqual([6, 9]);
  });

  it('pesos 6/4 dão o mesmo que 60/40', () => {
    const a = calcularMedia(
      disciplina(pis, { tipo: 'composta', pesoComponentes: 60, pesoGerais: 40 }, {}, [componente('c', 4, [5])]),
    );
    const b = calcularMedia(
      disciplina(pis, { tipo: 'composta', pesoComponentes: 6, pesoGerais: 4 }, {}, [componente('c', 4, [5])]),
    );
    expect(b.media).toBeCloseTo(a.media ?? Number.NaN, 12);
  });

  it('sem média enquanto faltar componente ou avaliação geral', () => {
    const incompleta = calcularMedia(
      disciplina(pis, { tipo: 'composta', pesoComponentes: 60, pesoGerais: 40 }, {}, [
        componente('a', 4, [7]),
        componente('b', 4, [null]),
      ]),
    );
    expect(incompleta.motivo).toBe('componentes_incompletos');
    const semGerais = calcularMedia(
      disciplina([av('PI1', null)], { tipo: 'composta', pesoComponentes: 60, pesoGerais: 40 }, {}, [
        componente('a', 4, [7]),
      ]),
    );
    expect(semGerais.motivo).toBe('gerais_sem_nota');
    const semComponentes = calcularMedia(disciplina(pis, { tipo: 'composta', pesoComponentes: 60, pesoGerais: 40 }));
    expect(semComponentes.motivo).toBe('sem_componentes');
  });

  it('peso zero numa parte dispensa essa parte', () => {
    const r = calcularMedia(
      disciplina([], { tipo: 'composta', pesoComponentes: 1, pesoGerais: 0 }, {}, [componente('a', 4, [7])]),
    );
    expect(r.media).toBe(7);
  });
});

describe('propriedades da média ponderada', () => {
  const arbAvaliacao = fc.record({
    nota: fc.option(
      fc.integer({ min: 0, max: 1000 }).map((k) => k / 100),
      { nil: null },
    ),
    peso: fc.integer({ min: 0, max: 50 }).map((k) => k / 10),
    tipo: fc.constantFrom('Prova', 'Atividade', 'Trabalho'),
  });
  const montar = (itens: { nota: number | null; peso: number; tipo: string }[]): Avaliacao[] =>
    itens.map((item, i) => av(`a${i}`, item.nota, { peso: item.peso, tipo: item.tipo }));

  it('fica entre a menor e a maior nota consideradas', () => {
    fc.assert(
      fc.property(fc.array(arbAvaliacao, { maxLength: 15 }), (itens) => {
        const r = calcularMedia(disciplina(montar(itens)));
        if (r.media === null) return;
        const notas = itens.filter((i) => i.nota !== null && i.peso > 0).map((i) => i.nota as number);
        expect(r.media).toBeGreaterThanOrEqual(Math.min(...notas) - 1e-9);
        expect(r.media).toBeLessThanOrEqual(Math.max(...notas) + 1e-9);
      }),
      { numRuns: 1000 },
    );
  });

  it('não muda ao multiplicar todos os pesos pelo mesmo fator', () => {
    fc.assert(
      fc.property(fc.array(arbAvaliacao, { maxLength: 15 }), fc.integer({ min: 2, max: 9 }), (itens, fator) => {
        const a = calcularMedia(disciplina(montar(itens))).media;
        const b = calcularMedia(disciplina(montar(itens.map((i) => ({ ...i, peso: i.peso * fator }))))).media;
        if (a === null) expect(b).toBeNull();
        else expect(b).toBeCloseTo(a, 9);
      }),
      { numRuns: 1000 },
    );
  });

  /** Sobe a nota de uma avaliação e devolve as médias antes e depois. */
  function subirNota(
    itens: { nota: number | null; peso: number; tipo: string }[],
    qual: number,
    descarte: number,
  ): [number | null, number | null] {
    const indice = qual % itens.length;
    const estrategia = {
      tipo: 'ponderada' as const,
      faltanteComoZero: true,
      ...(descarte > 0 ? { descartarMenores: { quantidade: descarte, tipos: ['Atividade'] } } : {}),
    };
    const antes = calcularMedia(disciplina(montar(itens), estrategia)).media;
    const subiu = itens.map((item, i) => (i === indice ? { ...item, nota: 10 } : item));
    return [antes, calcularMedia(disciplina(montar(subiu), estrategia)).media];
  }

  it('subir uma nota nunca baixa a média sem descarte', () => {
    fc.assert(
      fc.property(fc.array(arbAvaliacao, { minLength: 1, maxLength: 12 }), fc.nat(), (itens, qual) => {
        const [antes, depois] = subirNota(itens, qual, 0);
        if (antes !== null && depois !== null) expect(depois).toBeGreaterThanOrEqual(antes - 1e-9);
      }),
      { numRuns: 1000 },
    );
  });

  it('com descarte, vale quando as avaliações descartáveis têm o mesmo peso', () => {
    fc.assert(
      fc.property(
        fc.array(arbAvaliacao, { minLength: 1, maxLength: 12 }),
        fc.nat(),
        fc.integer({ min: 1, max: 2 }),
        (itens, qual, descarte) => {
          const mesmoPeso = itens.map((item) => (item.tipo === 'Atividade' ? { ...item, peso: 1 } : item));
          const [antes, depois] = subirNota(mesmoPeso, qual, descarte);
          if (antes !== null && depois !== null) expect(depois).toBeGreaterThanOrEqual(antes - 1e-9);
        },
      ),
      { numRuns: 1000 },
    );
  });

  it('com descarte e pesos diferentes, subir uma nota pode baixar a média (igual à v1)', () => {
    // Achado pelo teste de propriedade: a nota que sobe tinha peso 0 e era a descartada;
    // depois de subir, o descarte passa para uma avaliação com peso.
    const [antes, depois] = subirNota(
      [
        { nota: null, peso: 0, tipo: 'Atividade' },
        { nota: 0.01, peso: 0.1, tipo: 'Atividade' },
        { nota: null, peso: 0.1, tipo: 'Prova' },
      ],
      0,
      1,
    );
    expect(antes).toBeCloseTo(0.005, 12);
    expect(depois).toBe(0);
  });
});

describe('detalhamento', () => {
  it('descreve cada passo em português', () => {
    const r = calcularMedia(
      disciplina(
        [
          av('Lista 1', 3, { tipo: 'Atividade' }),
          av('Lista 2', 8, { tipo: 'Atividade' }),
          av('P1', 7.5, { peso: 2 }),
          av('P2', null),
        ],
        { tipo: 'ponderada', descartarMenores: { quantidade: 1, tipos: ['Atividade'] } },
      ),
    );
    expect(r.passos.map(descreverPasso)).toEqual([
      'P2: sem nota, fica fora do cálculo',
      'Lista 1 (3/10) descartada: é a menor nota',
      'Lista 2: (8/10) × (1/3) = 0,2667',
      'P1: (7,5/10) × (2/3) = 0,5',
      'Média: 7,6667 (escala 10)',
    ]);
  });

  it('com mais de uma descartada, diz a posição de cada uma', () => {
    const r = calcularMedia(
      disciplina(
        [
          av('Lista 1', 3, { tipo: 'Atividade' }),
          av('Lista 2', 8, { tipo: 'Atividade' }),
          av('Lista 3', 5, { tipo: 'Atividade' }),
        ],
        { tipo: 'ponderada', descartarMenores: { quantidade: 2, tipos: ['Atividade'] } },
      ),
    );
    expect(r.passos.map(descreverPasso).filter((t) => t.includes('descartada'))).toEqual([
      'Lista 1 (3/10) descartada: 1ª das 2 menores notas',
      'Lista 3 (5/10) descartada: 2ª das 2 menores notas',
    ]);
  });
});
