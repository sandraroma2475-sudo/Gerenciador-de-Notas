import { describe, expect, it } from 'vitest';
import { iguais } from './igualdade.ts';

describe('iguais', () => {
  it('compara objetos sem ligar para a ordem das chaves', () => {
    expect(iguais({ a: 1, b: { c: [1, 2] } }, { b: { c: [1, 2] }, a: 1 })).toBe(true);
  });

  it('chave com undefined é o mesmo que chave ausente', () => {
    expect(iguais({ a: 1, b: undefined }, { a: 1 })).toBe(true);
  });

  it('acha diferenças em listas, tipos e valores', () => {
    expect(iguais([1, 2], [2, 1])).toBe(false);
    expect(iguais({ a: 1 }, { a: '1' })).toBe(false);
    expect(iguais({ a: [] }, { a: {} })).toBe(false);
    expect(iguais(null, {})).toBe(false);
    expect(iguais({ a: 1 }, { a: 1, b: 2 })).toBe(false);
  });
});
