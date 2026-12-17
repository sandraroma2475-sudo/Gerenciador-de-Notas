import { describe, expect, it } from 'vitest';
import { tituloDaPagina } from './titulo.ts';

describe('tituloDaPagina', () => {
  it('usa só o nome do projeto na página inicial', () => {
    expect(tituloDaPagina()).toBe('Gerenciador Acadêmico');
    expect(tituloDaPagina('')).toBe('Gerenciador Acadêmico');
  });

  it('põe o nome da página antes do nome do projeto', () => {
    expect(tituloDaPagina('Termos de uso')).toBe('Termos de uso · Gerenciador Acadêmico');
  });
});
