import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { executarFormula } from '../src/formula/index.ts';
import { chaveDeNome, compilarFormula, LIMITES_FORMULA, validarFormula } from '../src/index.ts';

type Valores = Record<string, number | null>;

function avaliar(expressao: string, valores: Valores = {}) {
  const compilada = compilarFormula(expressao);
  if (!compilada.ok) return compilada;
  const variaveis = new Map(Object.entries(valores).map(([nome, valor]) => [chaveDeNome(nome), { nome, valor }]));
  return executarFormula(compilada.programa, variaveis);
}

function valor(expressao: string, valores: Valores = {}): number {
  const resultado = avaliar(expressao, valores);
  if (!resultado.ok) throw new Error(`${expressao}: ${resultado.erro.mensagem}`);
  return resultado.valor;
}

function codigoDoErro(expressao: string, valores: Valores = {}): string {
  const resultado = avaliar(expressao, valores);
  if (resultado.ok) throw new Error(`${expressao} deveria falhar, deu ${resultado.valor}`);
  return resultado.erro.codigo;
}

describe('fórmulas: contas', () => {
  it.each([
    ['2 + 3 * 4', 14],
    ['(2 + 3) * 4', 20],
    ['10 / 4', 2.5],
    ['-2 ^ 2', -4],
    ['2 ^ 3 ^ 2', 512],
    ['2 ^ -1', 0.5],
    ['--3', 3],
    ['1,5 * 2', 3],
    ['.5 + 1', 1.5],
    ['2 × 3 ÷ 2', 3],
    ['5 − 2', 3],
  ])('%s = %d', (expressao, esperado) => {
    expect(valor(expressao)).toBeCloseTo(esperado, 12);
  });

  it('vírgula entre dígitos é decimal; com espaço ou ponto e vírgula separa argumentos', () => {
    expect(valor('max(1,5)')).toBe(1.5);
    expect(valor('max(1, 5)')).toBe(5);
    expect(valor('max(1;5)')).toBe(5);
  });

  it('funções', () => {
    expect(valor('min(3; 1; 2)')).toBe(1);
    expect(valor('menor(3; 1)')).toBe(1);
    expect(valor('max(3; 1; 2)')).toBe(3);
    expect(valor('maior(3; 1)')).toBe(3);
    expect(valor('media(2; 4; 9)')).toBe(5);
    expect(valor('soma(2; 4; 9)')).toBe(15);
    expect(valor('abs(2 - 7)')).toBe(5);
    expect(valor('raiz(16)')).toBe(4);
    expect(valor('arredondar(4,995; 2)')).toBe(5);
    expect(valor('arredondar(7,5)')).toBe(8);
  });

  it('nomes de funções e variáveis ignoram acentos e maiúsculas', () => {
    expect(valor('Média(p1; P2)', { P1: 4, P2: 6 })).toBe(5);
    expect(valor('MÉDIA(P1;P2)', { P1: 4, P2: 6 })).toBe(5);
  });
});

describe('fórmulas: condições', () => {
  it('se() escolhe o ramo e só avalia o ramo escolhido', () => {
    expect(valor('se(P1 >= 5; P1; 0)', { P1: 6 })).toBe(6);
    expect(valor('se(P1 >= 5; P1; 0)', { P1: 4 })).toBe(0);
    expect(valor('se(temNota(PSUB); PSUB; P1)', { P1: 4, PSUB: null })).toBe(4);
    expect(valor('se(temNota(PSUB); PSUB; P1)', { P1: 4, PSUB: 7 })).toBe(7);
  });

  it('e, ou, não e operadores equivalentes', () => {
    const v = { P: 6, E: 4 };
    expect(valor('se(P >= 5 e E >= 5; 1; 0)', v)).toBe(0);
    expect(valor('se(P >= 5 && E >= 5; 1; 0)', v)).toBe(0);
    expect(valor('se(P >= 5 ou E >= 5; 1; 0)', v)).toBe(1);
    expect(valor('se(P >= 5 || E >= 5; 1; 0)', v)).toBe(1);
    expect(valor('se(não P >= 5; 1; 0)', v)).toBe(0);
    expect(valor('se(nao E >= 5; 1; 0)', v)).toBe(1);
    expect(valor('se(!(E >= 5); 1; 0)', v)).toBe(1);
    expect(valor('se(P <> E; 1; 0)', v)).toBe(1);
    expect(valor('se(P = 6; 1; 0)', v)).toBe(1);
    expect(valor('se(P == 6; 1; 0)', v)).toBe(1);
    expect(valor('se(P != 6; 1; 0)', v)).toBe(0);
  });

  it('comparações toleram ruído de ponto flutuante', () => {
    expect(valor('se(0.1 + 0.2 == 0.3; 1; 0)')).toBe(1);
    expect(valor('se(P >= 5; 1; 0)', { P: 4.999999999999999 })).toBe(1);
    expect(valor('se(P > 5; 1; 0)', { P: 5.000000000000001 })).toBe(0);
  });
});

describe('fórmulas: definições em linhas', () => {
  it('usa definições anteriores e devolve a última linha', () => {
    const formula = `MP = (P1 + P2) / 2
ME = media(E1; E2)
MF = se(MP >= 5 e ME >= 5; 0,7 * MP + 0,3 * ME; min(MP; ME))`;
    expect(valor(formula, { P1: 6, P2: 8, E1: 9, E2: 7 })).toBeCloseTo(7.3, 12);
    expect(valor(formula, { P1: 3, P2: 4, E1: 9, E2: 7 })).toBe(3.5);
  });

  it('aceita ; como separador de linhas e definições lógicas', () => {
    expect(valor('A = 1; A + 1')).toBe(2);
    expect(valor('PASSOU = P >= 5\nse(PASSOU; 10; 0)', { P: 5 })).toBe(10);
  });
});

describe('fórmulas: erros', () => {
  it.each([
    ['', 'vazia'],
    ['  \n ; ', 'vazia'],
    ['2 +', 'sintaxe'],
    ['(2 + 3', 'sintaxe'],
    ['2 # 3', 'caractere_invalido'],
    ['P1 P2', 'sintaxe'],
    ['foo(1)', 'funcao_desconhecida'],
    ['se(1 > 2; 1)', 'argumentos'],
    ['abs(1; 2)', 'argumentos'],
    ['min()', 'argumentos'],
    ['temNota(1)', 'argumentos'],
    ['5 > 3', 'tipo'],
    ['se(5; 1; 2)', 'tipo'],
    ['1 + (2 > 1)', 'tipo'],
    ['se(1 > 0 e 3; 1; 2)', 'tipo'],
    ['1 < 2 < 3', 'sintaxe'],
    ['A = 1\nA = 2\nA', 'redefinicao'],
  ])('%j → %s', (expressao, codigo) => {
    const compilada = compilarFormula(expressao);
    expect(compilada.ok).toBe(false);
    if (!compilada.ok) expect(compilada.erro.codigo).toBe(codigo);
  });

  it('informa a posição do problema', () => {
    const compilada = compilarFormula('2 # 3');
    expect(compilada.ok ? null : compilada.erro.posicao).toBe(2);
  });

  it('erros que dependem das notas', () => {
    expect(codigoDoErro('1 / 0')).toBe('divisao_por_zero');
    expect(codigoDoErro('P1 / (P2 - P2)', { P1: 1, P2: 3 })).toBe('divisao_por_zero');
    expect(codigoDoErro('P9 + 1', { P1: 1 })).toBe('variavel_desconhecida');
    expect(codigoDoErro('P1 + P2', { P1: 1, P2: null })).toBe('variavel_sem_nota');
    expect(codigoDoErro('P1 = 3\nP1', { P1: 1 })).toBe('redefinicao');
    expect(codigoDoErro('raiz(0 - 4)')).toBe('resultado_invalido');
    expect(codigoDoErro('arredondar(1; 9)')).toBe('argumentos');
    expect(codigoDoErro('10 ^ 400')).toBe('resultado_invalido');
  });

  it('barra fórmulas grandes ou aninhadas demais', () => {
    const profunda = `${'('.repeat(LIMITES_FORMULA.profundidade + 5)}1${')'.repeat(LIMITES_FORMULA.profundidade + 5)}`;
    expect(codigoDoErroDeCompilacao(profunda)).toBe('muito_aninhada');
    expect(codigoDoErroDeCompilacao(`${'-'.repeat(200)}1`)).toBe('muito_aninhada');
    expect(codigoDoErroDeCompilacao('1+'.repeat(1100))).toBe('muito_longa');
    expect(codigoDoErroDeCompilacao(`1${' '.repeat(LIMITES_FORMULA.caracteres)}`)).toBe('muito_longa');
  });
});

function codigoDoErroDeCompilacao(expressao: string): string | null {
  const compilada = compilarFormula(expressao);
  return compilada.ok ? null : compilada.erro.codigo;
}

describe('validarFormula', () => {
  it('lista as variáveis usadas, sem as definidas na própria fórmula', () => {
    expect(validarFormula('MP = (P1 + P2) / 2\nse(temNota(PSUB); max(MP; PSUB); MP)')).toEqual({
      valida: true,
      variaveis: ['P1', 'P2', 'PSUB'],
    });
  });

  it('acusa variável que não existe na disciplina', () => {
    const resultado = validarFormula('(P1 + P4) / 2', ['P1', 'P2', 'P3']);
    expect(resultado.valida).toBe(false);
    expect(resultado.erro?.codigo).toBe('variavel_desconhecida');
  });
});

describe('fórmulas: robustez (fuzzing)', () => {
  const alfabeto = [...'0123456789.,;()+-*/^<>=!&| \nPETMIN_xyzáé#$"\'`[]{}'];

  it('nunca lança exceção para texto qualquer', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 300 }), (texto) => {
        compilarFormula(texto);
      }),
      { numRuns: 2000 },
    );
    fc.assert(
      fc.property(fc.string({ unit: 'binary', maxLength: 200 }), (texto) => {
        compilarFormula(texto);
      }),
      { numRuns: 1000 },
    );
  });

  it('com o alfabeto das fórmulas, o resultado é sempre erro ou número finito', () => {
    fc.assert(
      fc.property(fc.string({ unit: fc.constantFrom(...alfabeto), maxLength: 120 }), (texto) => {
        const resultado = avaliar(texto, { P: 6, E: 7, T: 8, P1: 5, P2: 0, MIN: 1 });
        if (resultado.ok) expect(Number.isFinite(resultado.valor)).toBe(true);
        else expect(resultado.erro.mensagem.length).toBeGreaterThan(0);
      }),
      { numRuns: 5000 },
    );
  });

  it('não usa eval nem Function (código fonte do motor)', async () => {
    const { readFile, readdir } = await import('node:fs/promises');
    // Caminhos como URL funcionam igual no Windows, no macOS e no Linux.
    const pasta = new URL('../src/formula/', import.meta.url);
    for (const arquivo of await readdir(pasta)) {
      const fonte = await readFile(new URL(arquivo, pasta), 'utf8');
      expect(fonte).not.toMatch(/\beval\s*\(|\bnew Function\b|\bFunction\s*\(/);
    }
  });
});
