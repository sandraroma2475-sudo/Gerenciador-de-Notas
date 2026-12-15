import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { arredondar, arredondarParaCima, chaveDoTipo, normalizarTexto } from '../src/index.ts';

describe('arredondar', () => {
  it.each([
    [4.995, 2, 5],
    [1.005, 2, 1.01],
    [2.675, 2, 2.68],
    [4.994999999999999, 2, 5],
    [4.99499999999, 2, 4.99],
    [7.25, 1, 7.3],
    [7.24, 1, 7.2],
    [123.456, 0, 123],
    [0, 2, 0],
    [1e-7, 2, 0],
    [-2.5, 0, -3],
    [6.6666666, 2, 6.67],
  ])('arredondar(%d, %d) = %d', (valor, casas, esperado) => {
    expect(arredondar(valor, casas)).toBe(esperado);
  });

  it('não devolve -0', () => {
    expect(Object.is(arredondar(-0.001, 2), 0)).toBe(true);
  });

  it('mantém valores não finitos', () => {
    expect(arredondar(Number.NaN, 2)).toBeNaN();
    expect(arredondar(Number.POSITIVE_INFINITY, 2)).toBe(Number.POSITIVE_INFINITY);
  });

  it('nunca se afasta mais de meia unidade da última casa', () => {
    fc.assert(
      fc.property(fc.double({ min: -1000, max: 1000, noNaN: true }), fc.integer({ min: 0, max: 4 }), (valor, casas) => {
        const resultado = arredondar(valor, casas);
        expect(Math.abs(resultado - valor)).toBeLessThanOrEqual(0.5 * 10 ** -casas + 1e-9);
      }),
    );
  });
});

describe('arredondarParaCima', () => {
  it.each([
    [6.001, 2, 6.01],
    [6.000000000001, 2, 6],
    [5.99, 2, 5.99],
    [0, 2, 0],
  ])('arredondarParaCima(%d, %d) = %d', (valor, casas, esperado) => {
    expect(arredondarParaCima(valor, casas)).toBe(esperado);
  });
});

describe('textos', () => {
  it('normaliza acentos, caixa e espaços', () => {
    expect(normalizarTexto('  Laboratório ')).toBe('laboratorio');
    expect(chaveDoTipo('')).toBe('outros');
    expect(chaveDoTipo('PROVA')).toBe(chaveDoTipo('prova'));
  });
});
