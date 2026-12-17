// @vitest-environment happy-dom
import 'fake-indexeddb/auto';
import type { DisciplinaDados, PeriodoDados } from '@gerenciador/esquemas';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { abrirBanco, type BancoDoApp } from './banco.ts';
import {
  apagarDisciplina,
  apagarPeriodo,
  atualizarDisciplina,
  ErroDeValidacao,
  lerTudo,
  restaurar,
  salvarDisciplina,
  salvarPeriodo,
  substituirTudo,
} from './repositorio.ts';

let banco: BancoDoApp;
let numero = 0;

beforeEach(async () => {
  banco = abrirBanco(`teste-${++numero}`);
  await banco.open();
});

afterEach(async () => {
  await banco.delete();
});

const periodo: PeriodoDados = { id: 'p1', ano: 2026, tipo: 'primeiro_semestre' };

function disciplina(id: string, periodoId = 'p1'): DisciplinaDados {
  return {
    id,
    periodoId,
    nome: `Disciplina ${id}`,
    creditos: { aula: 4, trabalho: 0 },
    origem: 'manual',
    criterio: { escala: 10, notaMinima: 5, casasDecimais: 2, estrategia: { tipo: 'ponderada' } },
    avaliacoes: [{ id: `${id}-p1`, nome: 'P1', tipo: 'Prova', nota: 7, peso: 1 }],
  };
}

describe('repositório', () => {
  it('grava e lê de volta semestres e disciplinas', async () => {
    await salvarPeriodo(banco, periodo);
    await salvarDisciplina(banco, disciplina('d1'));
    const tudo = await lerTudo(banco);
    expect(tudo.periodos).toEqual([periodo]);
    expect(tudo.disciplinas.map((d) => d.id)).toEqual(['d1']);
  });

  it('recusa disciplina inválida, com o caminho do problema', async () => {
    await salvarPeriodo(banco, periodo);
    const invalida = { ...disciplina('d1'), nome: '' };
    await expect(salvarDisciplina(banco, invalida)).rejects.toBeInstanceOf(ErroDeValidacao);
    try {
      await salvarDisciplina(banco, invalida);
    } catch (erro) {
      expect((erro as ErroDeValidacao).problemas[0]?.caminho).toBe('nome');
    }
    expect(await banco.disciplinas.count()).toBe(0);
  });

  it('recusa disciplina de um semestre que não existe', async () => {
    await expect(salvarDisciplina(banco, disciplina('d1', 'nao-existe'))).rejects.toThrow(/Semestre não encontrado/);
  });

  it('apagar disciplina leva junto cenários e horários, solta o evento, e desfazer devolve tudo', async () => {
    await salvarPeriodo(banco, periodo);
    await salvarDisciplina(banco, disciplina('d1'));
    await banco.cenarios.put({ id: 'c1', nome: 'Otimista', disciplinaId: 'd1', notas: { 'd1-p1': 9 } });
    await banco.blocos.put({ id: 'b1', disciplinaId: 'd1', dia: 'seg', inicio: '08:00', fim: '10:00', ativa: true });
    await banco.eventos.put({ id: 'e1', data: '2026-04-10', tipo: 'prova', disciplinaId: 'd1', titulo: 'P1' });
    const antes = await lerTudo(banco);

    const lixeira = await apagarDisciplina(banco, 'd1');
    expect(await banco.disciplinas.count()).toBe(0);
    expect(await banco.cenarios.count()).toBe(0);
    expect(await banco.blocos.count()).toBe(0);
    expect((await banco.eventos.get('e1'))?.disciplinaId).toBeUndefined();

    await restaurar(banco, lixeira);
    expect(await lerTudo(banco)).toEqual(antes);
  });

  it('apagar semestre apaga as disciplinas dele (e só as dele)', async () => {
    await salvarPeriodo(banco, periodo);
    await salvarPeriodo(banco, { id: 'p2', ano: 2026, tipo: 'segundo_semestre' });
    await salvarDisciplina(banco, disciplina('d1'));
    await salvarDisciplina(banco, disciplina('d2'));
    await salvarDisciplina(banco, disciplina('d3', 'p2'));

    const lixeira = await apagarPeriodo(banco, 'p1');
    expect(lixeira.disciplinas.map((d) => d.id).sort()).toEqual(['d1', 'd2']);
    expect((await banco.disciplinas.toArray()).map((d) => d.id)).toEqual(['d3']);

    await restaurar(banco, lixeira);
    expect(await banco.disciplinas.count()).toBe(3);
    expect(await banco.periodos.count()).toBe(2);
  });

  it('substituir tudo troca o conteúdo inteiro do banco', async () => {
    await salvarPeriodo(banco, periodo);
    await salvarDisciplina(banco, disciplina('d1'));
    const novo = {
      periodos: [{ id: 'p9', ano: 2025, tipo: 'segundo_semestre' as const }],
      disciplinas: [disciplina('d9', 'p9')],
      blocos: [],
      eventos: [],
      cenarios: [],
    };
    await substituirTudo(banco, novo);
    expect(await lerTudo(banco)).toEqual(novo);
  });
});

describe('atualizarDisciplina', () => {
  it('aplica a mudança sobre a versão mais nova (duas edições seguidas não se apagam)', async () => {
    await salvarPeriodo(banco, periodo);
    const d = disciplina('d1');
    await salvarDisciplina(banco, {
      ...d,
      avaliacoes: [...d.avaliacoes, { id: 'd1-p2', nome: 'P2', tipo: 'Prova', nota: null, peso: 1 }],
    });
    const notaDa = (id: string) => (x: DisciplinaDados) => ({
      ...x,
      avaliacoes: x.avaliacoes.map((a) => (a.id === id ? { ...a, nota: 9 } : a)),
    });
    await Promise.all([
      atualizarDisciplina(banco, 'd1', notaDa('d1-p1')),
      atualizarDisciplina(banco, 'd1', notaDa('d1-p2')),
    ]);
    const salva = await banco.disciplinas.get('d1');
    expect(salva?.avaliacoes.map((a) => a.nota)).toEqual([9, 9]);
  });

  it('não deixa a mudança trocar o id nem apontar para semestre inexistente', async () => {
    await salvarPeriodo(banco, periodo);
    await salvarDisciplina(banco, disciplina('d1'));
    await atualizarDisciplina(banco, 'd1', (x) => ({ ...x, id: 'outro' }));
    expect(await banco.disciplinas.get('outro')).toBeUndefined();
    await expect(atualizarDisciplina(banco, 'd1', (x) => ({ ...x, periodoId: 'nao-existe' }))).rejects.toThrow(
      /Semestre não encontrado/,
    );
  });

  it('avisa quando a disciplina já foi apagada', async () => {
    await expect(atualizarDisciplina(banco, 'sumiu', (x) => x)).rejects.toThrow(/não existe mais/);
  });

  it('tira dos cenários as notas de avaliações apagadas e devolve ao desfazer', async () => {
    await salvarPeriodo(banco, periodo);
    await salvarDisciplina(banco, disciplina('d1'));
    await banco.cenarios.put({ id: 'c1', nome: 'Otimista', disciplinaId: 'd1', notas: { 'd1-p1': 9 } });

    const { antes, notasRemovidas } = await atualizarDisciplina(banco, 'd1', (x) => ({ ...x, avaliacoes: [] }));
    expect(notasRemovidas).toEqual([{ cenarioId: 'c1', avaliacaoId: 'd1-p1', nota: 9 }]);
    expect((await banco.cenarios.get('c1'))?.notas).toEqual({});
    expect((await lerTudo(banco)).cenarios).toHaveLength(1);

    await atualizarDisciplina(banco, 'd1', (x) => ({ ...x, avaliacoes: antes.avaliacoes }), notasRemovidas);
    expect((await banco.cenarios.get('c1'))?.notas).toEqual({ 'd1-p1': 9 });
  });
});
