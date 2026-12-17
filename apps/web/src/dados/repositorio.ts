import {
  type BlocoAulaDados,
  type CenarioDados,
  type Dados,
  type DisciplinaDados,
  disciplinaSchema,
  type EventoDados,
  type PeriodoDados,
  periodoSchema,
} from '@gerenciador/esquemas';
import type { z } from 'zod';
import { iguais } from '../utilidades/igualdade.ts';
import type { BancoDoApp } from './banco.ts';

/** Problema de validação, com o caminho do campo e a mensagem em português. */
export interface ProblemaDeValidacao {
  readonly caminho: string;
  readonly mensagem: string;
}

/** Erro lançado quando um registro não passa no esquema; a tela mostra `problemas`. */
export class ErroDeValidacao extends Error {
  readonly problemas: readonly ProblemaDeValidacao[];

  constructor(problemas: readonly ProblemaDeValidacao[]) {
    super(problemas.map((p) => (p.caminho ? `${p.caminho}: ${p.mensagem}` : p.mensagem)).join('; '));
    this.name = 'ErroDeValidacao';
    this.problemas = problemas;
  }
}

function validar<T>(esquema: z.ZodType<T>, valor: unknown): T {
  const resultado = esquema.safeParse(valor);
  if (!resultado.success) {
    throw new ErroDeValidacao(
      resultado.error.issues.map((problema) => ({ caminho: problema.path.join('.'), mensagem: problema.message })),
    );
  }
  return resultado.data;
}

/** O que foi apagado de uma vez; `restaurar` devolve tudo (o "Desfazer"). */
export interface Lixeira {
  readonly periodos: readonly PeriodoDados[];
  readonly disciplinas: readonly DisciplinaDados[];
  readonly cenarios: readonly CenarioDados[];
  readonly blocos: readonly BlocoAulaDados[];
  /** Eventos como estavam antes de perderem o vínculo com a disciplina apagada. */
  readonly eventos: readonly EventoDados[];
}

const LIXEIRA_VAZIA: Lixeira = { periodos: [], disciplinas: [], cenarios: [], blocos: [], eventos: [] };

export async function salvarPeriodo(banco: BancoDoApp, periodo: PeriodoDados): Promise<PeriodoDados> {
  const valido = validar(periodoSchema, periodo);
  await banco.periodos.put(valido);
  return valido;
}

async function exigirPeriodo(banco: BancoDoApp, periodoId: string): Promise<void> {
  if ((await banco.periodos.get(periodoId)) === undefined) {
    throw new ErroDeValidacao([{ caminho: 'periodoId', mensagem: 'Semestre não encontrado.' }]);
  }
}

/** Valida e grava uma disciplina nova (ou inteira); o semestre dela precisa existir. */
export async function salvarDisciplina(banco: BancoDoApp, disciplina: DisciplinaDados): Promise<DisciplinaDados> {
  const valida = validar(disciplinaSchema, disciplina);
  await banco.transaction('rw', banco.periodos, banco.disciplinas, async () => {
    await exigirPeriodo(banco, valida.periodoId);
    await banco.disciplinas.put(valida);
  });
  return valida;
}

/** Nota de um cenário que saiu porque a avaliação dela foi apagada. */
export interface NotaDeCenario {
  readonly cenarioId: string;
  readonly avaliacaoId: string;
  readonly nota: number;
}

export interface Mudanca {
  readonly antes: DisciplinaDados;
  readonly depois: DisciplinaDados;
  /** Notas de cenários que perderam a avaliação; devolva-as ao desfazer. */
  readonly notasRemovidas: readonly NotaDeCenario[];
}

function idsDasAvaliacoes(disciplina: DisciplinaDados): Set<string> {
  return new Set(
    [...disciplina.avaliacoes, ...(disciplina.componentes ?? []).flatMap((c) => c.avaliacoes)].map((a) => a.id),
  );
}

/**
 * Muda uma disciplina a partir da versão mais nova do banco, numa transação:
 * duas edições seguidas nunca apagam uma à outra. Os cenários perdem as notas
 * de avaliações que deixaram de existir (e `devolver` põe notas de volta, para
 * o "Desfazer").
 */
export async function atualizarDisciplina(
  banco: BancoDoApp,
  id: string,
  transformar: (disciplina: DisciplinaDados) => DisciplinaDados,
  devolver: readonly NotaDeCenario[] = [],
): Promise<Mudanca> {
  return banco.transaction('rw', banco.periodos, banco.disciplinas, banco.cenarios, async () => {
    const antes = await banco.disciplinas.get(id);
    if (antes === undefined) {
      throw new ErroDeValidacao([{ caminho: '', mensagem: 'Esta disciplina não existe mais.' }]);
    }
    const depois = validar(disciplinaSchema, { ...transformar(antes), id });
    if (depois.periodoId !== antes.periodoId) await exigirPeriodo(banco, depois.periodoId);
    await banco.disciplinas.put(depois);

    const existentes = idsDasAvaliacoes(depois);
    const notasRemovidas: NotaDeCenario[] = [];
    for (const cenario of await banco.cenarios.where('disciplinaId').equals(id).toArray()) {
      const notas: Record<string, number> = {};
      for (const [avaliacaoId, nota] of Object.entries(cenario.notas)) {
        if (existentes.has(avaliacaoId)) notas[avaliacaoId] = nota;
        else notasRemovidas.push({ cenarioId: cenario.id, avaliacaoId, nota });
      }
      for (const nota of devolver) {
        if (nota.cenarioId === cenario.id && existentes.has(nota.avaliacaoId)) notas[nota.avaliacaoId] = nota.nota;
      }
      if (!iguais(notas, cenario.notas)) await banco.cenarios.put({ ...cenario, notas });
    }
    return { antes, depois, notasRemovidas };
  });
}

/** Junta tudo o que depende das disciplinas indicadas e apaga numa transação só. */
async function apagarDisciplinas(banco: BancoDoApp, ids: readonly string[]): Promise<Omit<Lixeira, 'periodos'>> {
  if (ids.length === 0) return LIXEIRA_VAZIA;
  const disciplinas = (await banco.disciplinas.bulkGet([...ids])).filter((d) => d !== undefined);
  const cenarios = await banco.cenarios
    .where('disciplinaId')
    .anyOf([...ids])
    .toArray();
  const blocos = await banco.blocos
    .where('disciplinaId')
    .anyOf([...ids])
    .toArray();
  const eventos = await banco.eventos
    .where('disciplinaId')
    .anyOf([...ids])
    .toArray();

  await banco.disciplinas.bulkDelete([...ids]);
  await banco.cenarios.bulkDelete(cenarios.map((c) => c.id));
  await banco.blocos.bulkDelete(blocos.map((b) => b.id));
  // O evento continua na agenda, só sem a disciplina.
  await banco.eventos.bulkPut(eventos.map(({ disciplinaId: _semVinculo, ...evento }) => evento));

  return { disciplinas, cenarios, blocos, eventos };
}

const TABELAS = (banco: BancoDoApp) =>
  [banco.periodos, banco.disciplinas, banco.cenarios, banco.blocos, banco.eventos] as const;

/** Apaga a disciplina, os cenários e os horários dela. Devolve o que saiu, para desfazer. */
export async function apagarDisciplina(banco: BancoDoApp, id: string): Promise<Lixeira> {
  return banco.transaction('rw', TABELAS(banco), async () => ({
    periodos: [],
    ...(await apagarDisciplinas(banco, [id])),
  }));
}

/** Apaga o semestre e tudo o que está nele. Devolve o que saiu, para desfazer. */
export async function apagarPeriodo(banco: BancoDoApp, id: string): Promise<Lixeira> {
  return banco.transaction('rw', TABELAS(banco), async () => {
    const periodo = await banco.periodos.get(id);
    const ids = (await banco.disciplinas.where('periodoId').equals(id).primaryKeys()) as string[];
    const resto = await apagarDisciplinas(banco, ids);
    await banco.periodos.delete(id);
    return { periodos: periodo ? [periodo] : [], ...resto };
  });
}

/** Devolve ao banco tudo o que estava na lixeira (o botão "Desfazer"). */
export async function restaurar(banco: BancoDoApp, lixeira: Lixeira): Promise<void> {
  await banco.transaction('rw', TABELAS(banco), async () => {
    await banco.periodos.bulkPut([...lixeira.periodos]);
    await banco.disciplinas.bulkPut([...lixeira.disciplinas]);
    await banco.cenarios.bulkPut([...lixeira.cenarios]);
    await banco.blocos.bulkPut([...lixeira.blocos]);
    await banco.eventos.bulkPut([...lixeira.eventos]);
  });
}

/** Todos os dados do banco, no formato do backup. */
export async function lerTudo(banco: BancoDoApp): Promise<Dados> {
  return banco.transaction('r', [...TABELAS(banco), banco.perfil], async () => {
    const perfil = await banco.perfil.get('perfil');
    return {
      ...(perfil ? { perfil: perfil.perfil } : {}),
      periodos: await banco.periodos.toArray(),
      disciplinas: await banco.disciplinas.toArray(),
      blocos: await banco.blocos.toArray(),
      eventos: await banco.eventos.toArray(),
      cenarios: await banco.cenarios.toArray(),
    };
  });
}

/** Troca tudo o que está no banco pelos dados (já validados) de um backup. */
export async function substituirTudo(banco: BancoDoApp, dados: Dados): Promise<void> {
  await banco.transaction('rw', [...TABELAS(banco), banco.perfil], async () => {
    await Promise.all([...TABELAS(banco), banco.perfil].map((tabela) => tabela.clear()));
    if (dados.perfil) await banco.perfil.put({ id: 'perfil', perfil: dados.perfil });
    await banco.periodos.bulkPut(dados.periodos);
    await banco.disciplinas.bulkPut(dados.disciplinas);
    await banco.blocos.bulkPut(dados.blocos);
    await banco.eventos.bulkPut(dados.eventos);
    await banco.cenarios.bulkPut(dados.cenarios);
  });
}
