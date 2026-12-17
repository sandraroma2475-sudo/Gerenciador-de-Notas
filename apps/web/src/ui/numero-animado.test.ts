import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { interpolar, prefereMenosMovimento, suavizar } from './numero-animado.ts';

describe('suavizar', () => {
  it('começa em 0, termina em 1 e não passa dos limites', () => {
    expect(suavizar(0)).toBe(0);
    expect(suavizar(1)).toBe(1);
    expect(suavizar(-3)).toBe(0);
    expect(suavizar(7)).toBe(1);
  });

  it('nunca volta para trás', () => {
    fc.assert(
      fc.property(fc.double({ min: 0, max: 1, noNaN: true }), fc.double({ min: 0, max: 1, noNaN: true }), (a, b) => {
        const [menor, maior] = a <= b ? [a, b] : [b, a];
        expect(suavizar(menor)).toBeLessThanOrEqual(suavizar(maior));
      }),
    );
  });
});

describe('interpolar', () => {
  it('chega exatamente no valor final', () => {
    expect(interpolar(0, 5.7, 1)).toBe(5.7);
    expect(interpolar(3.84, 0.1, 2)).toBe(0.1);
  });

  it('fica sempre entre o início e o fim', () => {
    fc.assert(
      fc.property(
        fc.double({ min: -100, max: 100, noNaN: true }),
        fc.double({ min: -100, max: 100, noNaN: true }),
        fc.double({ min: 0, max: 1, noNaN: true }),
        (de, para, p) => {
          const valor = interpolar(de, para, p);
          expect(valor).toBeGreaterThanOrEqual(Math.min(de, para) - 1e-9);
          expect(valor).toBeLessThanOrEqual(Math.max(de, para) + 1e-9);
        },
      ),
    );
  });
});

describe('prefereMenosMovimento', () => {
  it('fora do navegador, não reduz', () => {
    expect(prefereMenosMovimento()).toBe(false);
  });
});
