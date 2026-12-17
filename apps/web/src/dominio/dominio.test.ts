import { type DisciplinaDados, disciplinaSchema, type PeriodoDados } from '@gerenciador/esquemas';
import { calcularMedia, validarFormula } from '@gerenciador/motor-notas';
import { describe, expect, it } from 'vitest';
import {
  lerFormularioDaParte,
  lerFormularioDeAvaliacao,
  lerFormularioDeDisciplina,
  lerFormularioDePeriodo,
  lerNotaDoCampo,
  lerNumero,
  normalizarCodigo,
} from './formularios.ts';
import { MODELOS } from './modelos.ts';
import { avaliacoesSemNota, creditosDaPonderada, ponderadaDe } from './resumo.ts';
import { compararPeriodos, periodoInicial, periodoRepetido, rotuloDoPeriodo, semestreDaData } from './semestres.ts';

let contador = 0;
const idDeTeste = () => `id-${++contador}`;

function periodo(id: string, ano: number, tipo: PeriodoDados['tipo'], planejado = false): PeriodoDados {
  return { id, ano, tipo, ...(planejado ? { planejado } : {}) };
}

describe('semestres', () => {
  it('dá nome aos períodos', () => {
    expect(rotuloDoPeriodo(periodo('a', 2026, 'primeiro_semestre'))).toBe('1º semestre de 2026');
    expect(rotuloDoPeriodo(periodo('a', 2025, 'segundo_semestre'))).toBe('2º semestre de 2025');
    expect(rotuloDoPeriodo(periodo('a', 2025, 'anual'))).toBe('Anual de 2025');
    expect(rotuloDoPeriodo({ ...periodo('a', 2025, 'outro'), rotulo: 'Verão' })).toBe('Verão');
  });

  it('ordena do mais antigo para o mais recente', () => {
    const lista = [
      periodo('c', 2026, 'primeiro_semestre'),
      periodo('b', 2025, 'segundo_semestre'),
      periodo('a', 2025, 'primeiro_semestre'),
    ];
    expect([...lista].sort(compararPeriodos).map((p) => p.id)).toEqual(['a', 'b', 'c']);
  });

  it('julho ainda é 1º semestre; agosto já é 2º', () => {
    expect(semestreDaData(new Date(2026, 6, 31))).toEqual({ ano: 2026, tipo: 'primeiro_semestre' });
    expect(semestreDaData(new Date(2026, 7, 1))).toEqual({ ano: 2026, tipo: 'segundo_semestre' });
  });

  it('abre no semestre de hoje; senão, no mais recente não planejado', () => {
    const lista = [
      periodo('a', 2025, 'primeiro_semestre'),
      periodo('b', 2025, 'segundo_semestre'),
      periodo('c', 2027, 'primeiro_semestre', true),
    ];
    expect(periodoInicial(lista, new Date(2025, 9, 1))?.id).toBe('b');
    expect(periodoInicial(lista, new Date(2026, 3, 1))?.id).toBe('b');
    expect(periodoInicial([periodo('c', 2027, 'primeiro_semestre', true)], new Date(2026, 3, 1))?.id).toBe('c');
    expect(periodoInicial([], new Date())).toBeUndefined();
  });

  it('acha semestre repetido (menos "outro período" e o próprio, ao editar)', () => {
    const lista = [periodo('a', 2026, 'primeiro_semestre'), periodo('b', 2026, 'outro')];
    expect(periodoRepetido(lista, 2026, 'primeiro_semestre')).toBe(true);
    expect(periodoRepetido(lista, 2026, 'primeiro_semestre', 'a')).toBe(false);
    expect(periodoRepetido(lista, 2026, 'segundo_semestre')).toBe(false);
    expect(periodoRepetido(lista, 2026, 'outro')).toBe(false);
  });
});

describe('modelos de critério', () => {
  for (const modelo of MODELOS) {
    it(`"${modelo.nome}" gera uma disciplina válida e calculável`, () => {
      const conteudo = modelo.criar(idDeTeste);
      const disciplina: DisciplinaDados = {
        id: idDeTeste(),
        periodoId: 'p',
        nome: 'Teste',
        creditos: { aula: 4, trabalho: 0 },
        origem: 'modelo',
        ...conteudo,
      };
      expect(disciplinaSchema.safeParse(disciplina).success).toBe(true);
      // Sem notas ainda: sem média, mas sem erro de critério.
      expect(calcularMedia(disciplina).motivo).not.toBe('criterio_invalido');
    });
  }

  it('a fórmula do modelo é válida com as variáveis padrão', () => {
    const modelo = MODELOS.find((m) => m.id === 'formula');
    const estrategia = modelo?.criar(idDeTeste).criterio.estrategia;
    expect(estrategia?.tipo).toBe('formula');
    if (estrategia?.tipo === 'formula') expect(validarFormula(estrategia.expressao, ['P', 'E', 'T']).valida).toBe(true);
  });

  it('cada chamada cria ids novos (dois usos do modelo não colidem)', () => {
    const modelo = MODELOS[0];
    const a = modelo?.criar(idDeTeste).avaliacoes.map((x) => x.id) ?? [];
    const b = modelo?.criar(idDeTeste).avaliacoes.map((x) => x.id) ?? [];
    expect(a.some((id) => b.includes(id))).toBe(false);
  });
});

describe('formulários', () => {
  it('lê números no formato brasileiro', () => {
    expect(lerNumero('2,5')).toBe(2.5);
    expect(lerNumero(' 4 ')).toBe(4);
    expect(lerNumero('1.000,5')).toBeNull();
    expect(lerNumero('-1')).toBeNull();
    expect(lerNumero('')).toBeNull();
  });

  it('normaliza o código da disciplina', () => {
    expect(normalizarCodigo(' mac 2166 ')).toBe('MAC2166');
    expect(normalizarCodigo('   ')).toBeUndefined();
  });

  it('disciplina: exige nome e semestre e confere créditos e código', () => {
    const ok = lerFormularioDeDisciplina({
      nome: ' Cálculo I ',
      codigo: 'mat2453',
      creditosAula: '4',
      creditosTrabalho: '',
      periodoId: 'p1',
    });
    expect(ok).toEqual({
      ok: true,
      valor: { nome: 'Cálculo I', codigo: 'MAT2453', creditos: { aula: 4, trabalho: 0 }, periodoId: 'p1' },
    });

    const ruim = lerFormularioDeDisciplina({
      nome: '',
      codigo: 'MA-1',
      creditosAula: '4,5',
      creditosTrabalho: '61',
      periodoId: '',
    });
    expect(ruim.ok).toBe(false);
    if (!ruim.ok)
      expect(Object.keys(ruim.erros).sort()).toEqual([
        'codigo',
        'creditosAula',
        'creditosTrabalho',
        'nome',
        'periodoId',
      ]);
  });

  it('período: ano entre 1934 e 2100; planejado só quando marcado', () => {
    expect(lerFormularioDePeriodo({ ano: '2026', tipo: 'primeiro_semestre', planejado: false })).toEqual({
      ok: true,
      valor: { ano: 2026, tipo: 'primeiro_semestre' },
    });
    expect(lerFormularioDePeriodo({ ano: '2027', tipo: 'segundo_semestre', planejado: true })).toEqual({
      ok: true,
      valor: { ano: 2027, tipo: 'segundo_semestre', planejado: true },
    });
    expect(lerFormularioDePeriodo({ ano: '1800', tipo: 'anual', planejado: false }).ok).toBe(false);
  });

  it('avaliação: peso padrão 1, nota máxima igual à escala some, nota vazia é null', () => {
    expect(
      lerFormularioDeAvaliacao({ nome: 'P1', tipo: 'Prova', peso: '', notaMaxima: '10', nota: '', variavel: '' }, 10),
    ).toEqual({
      ok: true,
      valor: { nome: 'P1', tipo: 'Prova', peso: 1, notaMaxima: undefined, nota: null, variavel: undefined },
    });
    const comExtras = lerFormularioDeAvaliacao(
      { nome: 'Sub', tipo: 'Prova', peso: '2', notaMaxima: '20', nota: '15,5', variavel: 'PSUB' },
      10,
    );
    expect(comExtras.ok && comExtras.valor).toMatchObject({ peso: 2, notaMaxima: 20, nota: 15.5, variavel: 'PSUB' });
  });

  it('nota do campo: vazia, válida (até ponto extra) ou inválida', () => {
    expect(lerNotaDoCampo(' ')).toEqual({ tipo: 'vazia' });
    expect(lerNotaDoCampo('7,5')).toEqual({ tipo: 'valida', nota: 7.5 });
    expect(lerNotaDoCampo('10,5')).toEqual({ tipo: 'valida', nota: 10.5 });
    expect(lerNotaDoCampo('abc').tipo).toBe('invalida');
    expect(lerNotaDoCampo('1001').tipo).toBe('invalida');
  });

  it('parte: exige nome e créditos inteiros', () => {
    expect(lerFormularioDaParte({ nome: ' Cálculo ', creditos: '4' })).toEqual({
      ok: true,
      valor: { nome: 'Cálculo', creditos: 4 },
    });
    const ruim = lerFormularioDaParte({ nome: '', creditos: '2,5' });
    expect(ruim.ok).toBe(false);
    if (!ruim.ok) expect(Object.keys(ruim.erros).sort()).toEqual(['creditos', 'nome']);
  });

  it('avaliação: recusa variáveis reservadas ou mal formadas', () => {
    for (const variavel of ['P', 'e', 'não', '1A', 'P-1']) {
      const r = lerFormularioDeAvaliacao(
        { nome: 'X', tipo: 'Prova', peso: '1', notaMaxima: '', nota: '', variavel },
        10,
      );
      expect(r.ok).toBe(false);
    }
  });
});

describe('resumo', () => {
  const base = (id: string, notas: (number | null)[], creditos = { aula: 4, trabalho: 0 }): DisciplinaDados => ({
    id,
    periodoId: 'p',
    nome: id,
    creditos,
    origem: 'manual',
    criterio: { escala: 10, notaMinima: 5, casasDecimais: 2, estrategia: { tipo: 'ponderada' } },
    avaliacoes: notas.map((nota, i) => ({ id: `${id}-${i}`, nome: `A${i}`, tipo: 'Prova', nota, peso: 1 })),
  });

  it('só os créditos-aula pesam na ponderada (créditos-trabalho não se somam)', () => {
    expect(creditosDaPonderada(base('a', [], { aula: 4, trabalho: 2 }))).toBe(4);
  });

  it('disciplina só com créditos-trabalho fica fora da média do semestre', () => {
    // (8·4) / 4 = 8: o TCC (0 créditos-aula, nota 2) não entra.
    const resultado = ponderadaDe([base('a', [8]), base('tcc', [2], { aula: 0, trabalho: 6 })]);
    expect(resultado.media).toBe(8);
    expect(resultado.creditos).toBe(4);
    expect(resultado.disciplinas).toBe(1);
  });

  it('conta só avaliações ativas sem nota', () => {
    const d = base('a', [7, null, null]);
    expect(avaliacoesSemNota(d)).toBe(2);
    const comDesligada = { ...d, avaliacoes: d.avaliacoes.map((a, i) => (i === 2 ? { ...a, ativa: false } : a)) };
    expect(avaliacoesSemNota(comDesligada)).toBe(1);
  });

  it('média ponderada pelos créditos ignora quem ainda não tem média', () => {
    // (8·4 + 6·2) / 6 = 7,33…
    const resultado = ponderadaDe([base('a', [8]), base('b', [6], { aula: 2, trabalho: 0 }), base('c', [null])]);
    expect(resultado.media).toBeCloseTo(44 / 6, 10);
    expect(resultado.creditos).toBe(6);
    expect(resultado.disciplinas).toBe(2);
  });
});
