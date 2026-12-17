import { type DisciplinaDados, disciplinaSchema } from '@gerenciador/esquemas';
import { calcularMedia } from '@gerenciador/motor-notas';
import { describe, expect, it } from 'vitest';
import {
  adicionarAvaliacao,
  adicionarComponente,
  alternarAtiva,
  aplicarCriterio,
  definirNota,
  devolverComponente,
  editarComponente,
  encontrarAvaliacao,
  formulaInicial,
  problemasDoCriterio,
  rascunhoAlterado,
  rascunhoDe,
  removerAvaliacao,
  removerComponente,
  substituirAvaliacao,
  tiposPresentes,
  trocarTipoDeEstrategia,
  variaveisDisponiveis,
  variavelEmUso,
} from './edicao.ts';

function base(): DisciplinaDados {
  return {
    id: 'd',
    periodoId: 'p',
    nome: 'Física I',
    creditos: { aula: 4, trabalho: 0 },
    origem: 'manual',
    criterio: { escala: 10, notaMinima: 5, casasDecimais: 2, estrategia: { tipo: 'ponderada' } },
    avaliacoes: [
      { id: 'p1', nome: 'P1', tipo: 'Prova', nota: 6, peso: 3 },
      { id: 'p2', nome: 'P2', tipo: 'Prova', nota: null, peso: 3 },
      { id: 'l1', nome: 'Lista 1', tipo: 'Atividade', nota: 10, peso: 1 },
    ],
  };
}

function composta(): DisciplinaDados {
  return {
    ...base(),
    criterio: { ...base().criterio, estrategia: { tipo: 'composta', pesoComponentes: 60, pesoGerais: 40 } },
    avaliacoes: [{ id: 'pi', nome: 'PI', tipo: 'Prova', nota: 7, peso: 1 }],
    componentes: [
      {
        id: 'a',
        nome: 'Parte A',
        creditos: 2,
        estrategia: { tipo: 'ponderada' },
        avaliacoes: [{ id: 'a1', nome: 'A1', tipo: 'Prova', nota: 8, peso: 1 }],
      },
    ],
  };
}

describe('avaliações', () => {
  it('lança e apaga a nota sem mexer na original', () => {
    const original = base();
    const nova = definirNota(original, 'p2', 7.5);
    expect(encontrarAvaliacao(nova, 'p2')?.avaliacao.nota).toBe(7.5);
    expect(encontrarAvaliacao(original, 'p2')?.avaliacao.nota).toBeNull();
    expect(encontrarAvaliacao(definirNota(nova, 'p2', null), 'p2')?.avaliacao.nota).toBeNull();
  });

  it('acha avaliações também dentro das partes', () => {
    expect(encontrarAvaliacao(composta(), 'a1')).toMatchObject({ indice: 0, componenteId: 'a' });
    expect(encontrarAvaliacao(definirNota(composta(), 'a1', 3), 'a1')?.avaliacao.nota).toBe(3);
    expect(encontrarAvaliacao(base(), 'nao-existe')).toBeUndefined();
  });

  it('desliga e religa sem deixar "ativa: true" sobrando', () => {
    const desligada = alternarAtiva(base(), 'l1');
    expect(encontrarAvaliacao(desligada, 'l1')?.avaliacao.ativa).toBe(false);
    expect(encontrarAvaliacao(alternarAtiva(desligada, 'l1'), 'l1')?.avaliacao).not.toHaveProperty('ativa');
  });

  it('apagar e devolver na mesma posição dá a disciplina de antes', () => {
    const original = base();
    const posicao = encontrarAvaliacao(original, 'p2');
    if (!posicao) throw new Error('faltou a P2');
    const sem = removerAvaliacao(original, 'p2');
    expect(sem.avaliacoes.map((a) => a.id)).toEqual(['p1', 'l1']);
    expect(adicionarAvaliacao(sem, posicao.avaliacao, { indice: posicao.indice })).toEqual(original);
  });

  it('acrescenta no fim por padrão, ou dentro da parte indicada', () => {
    const nova = { id: 'n', nome: 'Nova', tipo: 'Prova', nota: null, peso: 1 };
    expect(adicionarAvaliacao(base(), nova).avaliacoes.at(-1)?.id).toBe('n');
    const naParte = adicionarAvaliacao(composta(), nova, { componenteId: 'a' });
    expect(naParte.componentes?.[0]?.avaliacoes.map((a) => a.id)).toEqual(['a1', 'n']);
    // Parte que não existe mais: vai para a lista geral, nada se perde.
    expect(adicionarAvaliacao(composta(), nova, { componenteId: 'sumiu' }).avaliacoes.at(-1)?.id).toBe('n');
  });

  it('substitui pela de mesmo id', () => {
    const editada = { id: 'p1', nome: 'Prova 1', tipo: 'Prova', nota: 6, peso: 2 };
    expect(substituirAvaliacao(base(), editada).avaliacoes[0]).toEqual(editada);
  });
});

describe('partes (disciplina composta)', () => {
  it('acrescenta, edita, apaga e devolve partes', () => {
    const parte = { id: 'b', nome: 'Parte B', creditos: 2, estrategia: { tipo: 'ponderada' as const }, avaliacoes: [] };
    const com = adicionarComponente(composta(), parte);
    expect(com.componentes?.map((c) => c.id)).toEqual(['a', 'b']);
    const editada = editarComponente(com, 'a', { nome: 'Cálculo', creditos: 4 });
    expect(editada.componentes?.[0]).toMatchObject({ nome: 'Cálculo', creditos: 4, avaliacoes: [{ id: 'a1' }] });
    const sem = removerComponente(editada, 'a');
    expect(sem.componentes?.map((c) => c.id)).toEqual(['b']);
    expect(devolverComponente(sem, editada.componentes?.[0] ?? parte, 0)).toEqual(editada);
  });
});

describe('estratégia', () => {
  it('lista os tipos sem repetir, ignorando maiúsculas e acentos', () => {
    const avaliacoes = [
      { id: '1', nome: 'a', tipo: 'Relatório', nota: null, peso: 1 },
      { id: '2', nome: 'b', tipo: 'relatorio', nota: null, peso: 1 },
      { id: '3', nome: 'c', tipo: 'Prova', nota: null, peso: 1 },
    ];
    expect(tiposPresentes(avaliacoes)).toEqual(['Relatório', 'Prova']);
  });

  it('a fórmula inicial usa os grupos que existem', () => {
    expect(formulaInicial(base().avaliacoes)).toBe('media(P; E)');
    expect(formulaInicial([{ id: '1', nome: 'T1', tipo: 'Trabalho', nota: null, peso: 1 }])).toBe('T');
    expect(formulaInicial([])).toBe('P');
  });

  it('ao trocar de tipo, aproveita descarte e faltante, e recupera o que já foi escrito', () => {
    const ponderada = {
      tipo: 'ponderada' as const,
      descartarMenores: { quantidade: 1, tipos: ['Atividade'] },
      faltanteComoZero: true,
    };
    const porTipo = trocarTipoDeEstrategia(ponderada, 'porTipo', base().avaliacoes);
    expect(porTipo).toEqual({
      tipo: 'porTipo',
      pesosPorTipo: { Prova: 1, Atividade: 1 },
      descartarMenores: { quantidade: 1, tipos: ['Atividade'] },
      faltanteComoZero: true,
    });
    const formula = trocarTipoDeEstrategia(porTipo, 'formula', base().avaliacoes);
    expect(formula).toEqual({ tipo: 'formula', expressao: 'media(P; E)' });
    const guardada = { tipo: 'formula' as const, expressao: 'max(P1; P2)' };
    expect(trocarTipoDeEstrategia(porTipo, 'formula', [], { formula: guardada })).toBe(guardada);
    expect(trocarTipoDeEstrategia(ponderada, 'ponderada', [])).toBe(ponderada);
    expect(trocarTipoDeEstrategia(ponderada, 'composta', [])).toEqual({
      tipo: 'composta',
      pesoComponentes: 60,
      pesoGerais: 40,
    });
  });
});

describe('aplicarCriterio', () => {
  it('ao sair da composta, as avaliações das partes vão para a lista geral', () => {
    const d = composta();
    const rascunho = { ...rascunhoDe(d), criterio: { ...d.criterio, estrategia: { tipo: 'ponderada' as const } } };
    const nova = aplicarCriterio(d, rascunho);
    expect(nova.avaliacoes.map((a) => a.id)).toEqual(['pi', 'a1']);
    expect(nova).not.toHaveProperty('componentes');
    expect(disciplinaSchema.safeParse(nova).success).toBe(true);
  });

  it('ao entrar na composta, começa sem partes e com as avaliações como gerais', () => {
    const d = base();
    const estrategia = trocarTipoDeEstrategia(d.criterio.estrategia, 'composta', d.avaliacoes);
    const nova = aplicarCriterio(d, { ...rascunhoDe(d), criterio: { ...d.criterio, estrategia } });
    expect(nova.componentes).toEqual([]);
    expect(nova.avaliacoes).toEqual(d.avaliacoes);
    expect(calcularMedia(nova).motivo).toBe('sem_componentes');
  });

  it('aplica a estratégia de cada parte e ignora partes que sumiram', () => {
    const d = composta();
    const rascunho = {
      criterio: d.criterio,
      estrategiasDasPartes: { a: { tipo: 'formula' as const, expressao: 'P' }, sumiu: { tipo: 'ponderada' as const } },
    };
    const nova = aplicarCriterio(d, rascunho);
    expect(nova.componentes?.map((c) => c.estrategia)).toEqual([{ tipo: 'formula', expressao: 'P' }]);
  });

  it('sabe quando o rascunho mudou', () => {
    const d = base();
    expect(rascunhoAlterado(d, rascunhoDe(d))).toBe(false);
    expect(rascunhoAlterado(d, { ...rascunhoDe(d), criterio: { ...d.criterio, notaMinima: 6 } })).toBe(true);
  });
});

describe('fórmulas e variáveis', () => {
  it('acha variável repetida ignorando acento e maiúsculas', () => {
    const d = substituirAvaliacao(base(), {
      id: 'p2',
      nome: 'Sub',
      tipo: 'Prova',
      nota: null,
      peso: 1,
      variavel: 'PSÚB',
    });
    expect(variavelEmUso(d, 'psub')).toBe(true);
    expect(variavelEmUso(d, 'psub', 'p2')).toBe(false);
    expect(variavelEmUso(d, 'REC')).toBe(false);
  });

  it('lista os nomes que a fórmula pode usar', () => {
    expect(variaveisDisponiveis(base().avaliacoes).sort()).toEqual(['E', 'E1', 'P', 'P1', 'P2', 'T'].sort());
  });

  it('não deixa salvar fórmula com erro ou com nome que não existe', () => {
    const d = base();
    const comFormula = (expressao: string) => ({
      ...rascunhoDe(d),
      criterio: { ...d.criterio, estrategia: { tipo: 'formula' as const, expressao } },
    });
    expect(problemasDoCriterio(d, comFormula('0,7 * P + 0,3 * E'))).toEqual([]);
    expect(problemasDoCriterio(d, comFormula('P3 + 1'))).toHaveLength(1);
    expect(problemasDoCriterio(d, comFormula('(P + '))).toHaveLength(1);
  });

  it('confere a fórmula de cada parte e a nota mínima', () => {
    const d = composta();
    const rascunho = {
      criterio: { ...d.criterio, notaMinima: 11 },
      estrategiasDasPartes: { a: { tipo: 'formula' as const, expressao: 'X9' } },
    };
    const problemas = problemasDoCriterio(d, rascunho);
    expect(problemas).toHaveLength(2);
    expect(problemas[0]).toMatch(/^Fórmula de Parte A:/);
    expect(problemas[1]).toBe('A nota mínima passa da escala.');
  });
});
