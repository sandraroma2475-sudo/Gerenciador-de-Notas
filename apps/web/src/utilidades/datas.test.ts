import { describe, expect, it } from 'vitest';
import { dataBrasileira } from './datas.ts';

describe('dataBrasileira', () => {
  it('troca a ordem sem depender do fuso', () => {
    expect(dataBrasileira('2026-12-16')).toBe('16/12/2026');
    expect(dataBrasileira('2027-01-01')).toBe('01/01/2027');
  });

  it('recusa formatos inesperados', () => {
    expect(() => dataBrasileira('16/12/2026')).toThrow();
    expect(() => dataBrasileira('')).toThrow();
  });
});
