import { calcularNotaNecessaria, type DisciplinaCalculo } from '@gerenciador/motor-notas';
import { describe, expect, it } from 'vitest';
import {
  detalhesDaAvaliacao,
  formatarMedia,
  lerNotaDigitada,
  textoDaSituacao,
  textoDasSemNota,
  textoDoMotivo,
  textoDosCreditos,
  textoNotaNecessaria,
} from './apresentacao.ts';

describe('lerNotaDigitada', () => {
  it.each([
    ['6,5', 6.5],
    ['6.5', 6.5],
    [' 7 ', 7],
    ['0', 0],
    ['10', 10],
    ['10,0', 10],
    ['7,25', 7.25],
    ['3,125', 3.125],
  ])('aceita "%s"', (texto, nota) => {
    expect(lerNotaDigitada(texto, 10)).toEqual({ tipo: 'valida', nota });
  });

  it('campo vazio não é erro', () => {
    expect(lerNotaDigitada('', 10)).toEqual({ tipo: 'vazia' });
    expect(lerNotaDigitada('   ', 10)).toEqual({ tipo: 'vazia' });
  });

  it.each(['10,5', '11', '-1', '1e1', 'abc', '6,5,1', '6 5', '1.000,5', 'Infinity', '0x5', ',5', '5,'])(
    'recusa "%s"',
    (texto) => {
      const resultado = lerNotaDigitada(texto, 10);
      expect(resultado.tipo).toBe('invalida');
    },
  );

  it('a mensagem usa a nota máxima da avaliação, com vírgula', () => {
    expect(lerNotaDigitada('8', 7.5)).toEqual({ tipo: 'invalida', mensagem: 'Use uma nota de 0 a 7,5.' });
  });
});

describe('textoDaSituacao', () => {
  it('não diz "reprovado" enquanto falta nota', () => {
    expect(textoDaSituacao('reprovado', true)).not.toMatch(/reprovad/i);
    expect(textoDaSituacao('reprovado', false)).toBe('Reprovado');
  });

  it('marca como parcial toda situação com nota faltando', () => {
    for (const situacao of ['aprovado', 'atencao', 'reprovado'] as const) {
      expect(textoDaSituacao(situacao, true)).toMatch(/até aqui$/);
    }
  });

  it('sem média não depende de faltar nota', () => {
    expect(textoDaSituacao('indefinido', true)).toBe(textoDaSituacao('indefinido', false));
  });
});

describe('formatarMedia', () => {
  it.each([
    [5.7, 2, '5,70'],
    [10, 2, '10,00'],
    [3.84, 2, '3,84'],
    [7.25, 1, '7,3'],
    [-0, 2, '0,00'],
  ])('formatarMedia(%d, %d) = %s', (valor, casas, esperado) => {
    expect(formatarMedia(valor, casas)).toBe(esperado);
  });
});

describe('textoNotaNecessaria', () => {
  function disciplina(p1: number | null, l1: number | null): DisciplinaCalculo {
    return {
      criterio: { escala: 10, notaMinima: 5, casasDecimais: 2, estrategia: { tipo: 'ponderada' } },
      avaliacoes: [
        { id: 'p1', nome: 'P1', tipo: 'Prova', nota: p1, peso: 3 },
        { id: 'p2', nome: 'P2', tipo: 'Prova', nota: null, peso: 3 },
        { id: 'l1', nome: 'Lista 1', tipo: 'Atividade', nota: l1, peso: 1 },
      ],
    };
  }
  const texto = (d: DisciplinaCalculo) => textoNotaNecessaria(calcularNotaNecessaria(d, { alvos: ['p2'] }), 'p2', 'P2');

  it('diz quanto falta quando é possível', () => {
    // (4,5·3 + x·3 + 9·1) / 7 ≥ 5  →  x ≥ 4,1666…  →  4,17
    expect(texto(disciplina(4.5, 9))).toBe('Para fechar com 5, a P2 precisa de 4,17.');
  });

  it('avisa quando a média já está garantida', () => {
    expect(texto(disciplina(10, 10))).toBe('Mesmo com 0 na P2, a média chega a 5.');
  });

  it('diz, sem alarde, quando nem a nota máxima basta', () => {
    expect(texto(disciplina(0, 0))).toBe('Mesmo com 10 na P2, a média fica abaixo de 5.');
  });

  it('sem nenhuma nota ainda dá para calcular (a P2 sozinha decide)', () => {
    expect(texto(disciplina(null, null))).toBe('Para fechar com 5, a P2 precisa de 5,00.');
  });
});

describe('textos das telas do app', () => {
  it('créditos-aula e créditos-trabalho, no singular e no plural', () => {
    expect(textoDosCreditos({ aula: 4, trabalho: 0 })).toBe('4 créditos-aula');
    expect(textoDosCreditos({ aula: 1, trabalho: 1 })).toBe('1 crédito-aula e 1 crédito-trabalho');
    expect(textoDosCreditos({ aula: 0, trabalho: 2 })).toBe('2 créditos-trabalho');
    expect(textoDosCreditos({ aula: 0, trabalho: 0 })).toBe('Sem créditos');
  });

  it('todo motivo de "sem média" tem um texto que aponta o próximo passo', () => {
    const motivos = [
      'sem_avaliacoes_com_nota',
      'soma_dos_pesos_zero',
      'erro_na_formula',
      'sem_componentes',
      'componentes_incompletos',
      'gerais_sem_nota',
      'criterio_invalido',
      undefined,
    ] as const;
    for (const motivo of motivos) expect(textoDoMotivo(motivo)).toMatch(/\.$/);
    expect(textoDoMotivo('erro_na_formula', 'Falta fechar parêntese.')).toBe(
      'A fórmula tem um problema: Falta fechar parêntese.',
    );
  });

  it('conta as avaliações sem nota', () => {
    expect(textoDasSemNota(0, 0)).toBe('Nenhuma avaliação ainda');
    expect(textoDasSemNota(0, 3)).toBe('Todas as notas lançadas');
    expect(textoDasSemNota(1, 3)).toBe('1 avaliação sem nota');
    expect(textoDasSemNota(2, 3)).toBe('2 avaliações sem nota');
  });

  it('detalhes da avaliação mostram "vale" só quando foge da escala', () => {
    expect(detalhesDaAvaliacao({ tipo: 'Prova', peso: 3 }, 10)).toBe('Prova · peso 3');
    expect(detalhesDaAvaliacao({ tipo: 'Lista', peso: 0.5, notaMaxima: 10 }, 10)).toBe('Lista · peso 0,5');
    expect(detalhesDaAvaliacao({ tipo: 'Relatório', peso: 1, notaMaxima: 20 }, 10)).toBe(
      'Relatório · peso 1 · vale 20',
    );
  });
});
