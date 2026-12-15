import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { compilarFormula } from '../src/index.ts';

/** Os exemplos do guia de fórmulas precisam continuar válidos. */
describe('docs/formulas.md', () => {
  const guia = readFileSync(new URL('../../../docs/formulas.md', import.meta.url), 'utf8');
  const exemplos = [...guia.matchAll(/```formula\n([\s\S]*?)```/g)].map((m) => (m[1] ?? '').trim());

  it('tem exemplos', () => {
    expect(exemplos.length).toBeGreaterThanOrEqual(5);
  });

  it.each(exemplos)('compila: %s', (exemplo) => {
    const compilada = compilarFormula(exemplo);
    expect(compilada.ok ? 'ok' : compilada.erro.mensagem).toBe('ok');
  });
});
