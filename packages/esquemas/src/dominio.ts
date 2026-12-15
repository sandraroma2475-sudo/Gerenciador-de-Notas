/**
 * Esquemas do domínio (dados da conta de uma pessoa), em Zod.
 *
 * São a fonte única do formato dos dados: validam backups, alimentam o banco
 * local e, na Fase 1, geram o JSON Schema e os tipos da API.
 * Não há nome, e-mail nem número USP aqui: o backup só leva dados acadêmicos.
 */
import { LIMITES_FORMULA } from '@gerenciador/motor-notas';
import { z } from 'zod';
import { CHAVES_PROIBIDAS, LIMITES } from './limites.ts';

/** Sem caracteres de controle (permite quebra de linha só onde indicado). */
const SEM_CONTROLE = /^\P{Cc}*$/u;
const SEM_CONTROLE_EXCETO_QUEBRA = /^(?:\P{Cc}|\n)*$/u;

export const idSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/, { error: 'Identificador inválido.' });

export const textoCurto = (maximo: number) =>
  z
    .string()
    .min(1)
    .max(maximo)
    .regex(SEM_CONTROLE, { error: 'Texto com caracteres de controle.' })
    .refine((texto) => texto.trim().length > 0, { error: 'Texto vazio.' });

export const textoLongo = (maximo: number) =>
  z.string().max(maximo).regex(SEM_CONTROLE_EXCETO_QUEBRA, { error: 'Texto com caracteres de controle.' });

/** Data no formato AAAA-MM-DD, existente no calendário. */
export const dataSchema = z.iso.date({ error: 'Data inválida (use AAAA-MM-DD).' });

/** Horário HH:MM, 00:00 a 23:59. */
export const horarioSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, { error: 'Horário inválido (use HH:MM).' });

/** Nomes reservados: variáveis de grupo e palavras da linguagem de fórmulas. */
const NOMES_RESERVADOS = new Set(['P', 'E', 'T', 'OU', 'NAO']);

/** Nome de variável de fórmula: letra, depois letras, dígitos ou _ (ex.: P1, PSUB). */
export const nomeVariavelSchema = z
  .string()
  .regex(/^[\p{L}_][\p{L}\p{N}_]{0,23}$/u, { error: 'Nome de variável inválido (ex.: P1, PSUB).' })
  .refine((nome) => !NOMES_RESERVADOS.has(nome.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()), {
    error: 'Nome reservado (P, E, T, ou, não).',
  });

const chaveDeRegistro = (maximo: number) =>
  textoCurto(maximo).refine((chave) => !CHAVES_PROIBIDAS.has(chave), { error: 'Chave não permitida.' });

export const avaliacaoSchema = z.strictObject({
  id: idSchema,
  nome: textoCurto(80),
  tipo: textoCurto(40),
  variavel: nomeVariavelSchema.optional(),
  /** Pode passar da nota máxima (ponto extra); a tela avisa. */
  nota: z.number().min(0).max(1000).nullable(),
  notaMaxima: z.number().positive().max(1000).optional(),
  peso: z.number().min(0).max(1000),
  ativa: z.boolean().optional(),
  data: dataSchema.optional(),
});

export const regraDescarteSchema = z.strictObject({
  quantidade: z.int().min(1).max(20),
  tipos: z.array(textoCurto(40)).min(1).max(10),
});

export const estrategiaPonderadaSchema = z.strictObject({
  tipo: z.literal('ponderada'),
  descartarMenores: regraDescarteSchema.optional(),
  faltanteComoZero: z.boolean().optional(),
});

export const estrategiaPorTipoSchema = z.strictObject({
  tipo: z.literal('porTipo'),
  pesosPorTipo: z
    .record(chaveDeRegistro(40), z.number().min(0).max(1000))
    .refine((pesos) => Object.keys(pesos).length <= 20, { error: 'No máximo 20 tipos.' }),
  pesoTiposNaoListados: z.number().min(0).max(1000).optional(),
  descartarMenores: regraDescarteSchema.optional(),
  faltanteComoZero: z.boolean().optional(),
});

export const estrategiaFormulaSchema = z.strictObject({
  tipo: z.literal('formula'),
  /** A sintaxe é conferida pelo motor; aqui só o tamanho (fórmula com erro não impede importar). */
  expressao: z.string().min(1).max(LIMITES_FORMULA.caracteres),
  grupos: z
    .record(
      nomeVariavelSchema.refine((n) => !CHAVES_PROIBIDAS.has(n)),
      textoCurto(40),
    )
    .refine((grupos) => Object.keys(grupos).length <= 10, { error: 'No máximo 10 grupos.' })
    .optional(),
});

export const estrategiaCompostaSchema = z.strictObject({
  tipo: z.literal('composta'),
  pesoComponentes: z.number().min(0).max(1000),
  pesoGerais: z.number().min(0).max(1000),
});

export const estrategiaSimplesSchema = z.discriminatedUnion('tipo', [
  estrategiaPonderadaSchema,
  estrategiaPorTipoSchema,
  estrategiaFormulaSchema,
]);

export const estrategiaSchema = z.discriminatedUnion('tipo', [
  estrategiaPonderadaSchema,
  estrategiaPorTipoSchema,
  estrategiaFormulaSchema,
  estrategiaCompostaSchema,
]);

export const criterioSchema = z.strictObject({
  escala: z.number().positive().max(1000),
  notaMinima: z.number().min(0).max(1000),
  casasDecimais: z.int().min(0).max(4),
  margemAtencao: z.number().min(0.5).max(1).optional(),
  estrategia: estrategiaSchema,
});

export const componenteSchema = z.strictObject({
  id: idSchema,
  nome: textoCurto(160),
  creditos: z.number().min(0).max(60),
  estrategia: estrategiaSimplesSchema,
  avaliacoes: z.array(avaliacaoSchema).max(LIMITES.avaliacoesPorDisciplina),
});

export const frequenciaSchema = z.strictObject({
  /** Faltas já tidas; `null` se a pessoa não quis registrar. */
  faltas: z.int().min(0).max(1000).nullable(),
  /** Fração mínima de presença (padrão 0,7, a verificar por disciplina). */
  presencaMinima: z.number().min(0).max(1),
  /** Total de aulas, se a pessoa preferir informar em vez de usar a grade. */
  totalAulas: z.int().min(0).max(2000).optional(),
  blocosConsecutivosContamComoUma: z.boolean().optional(),
});

/** Código de disciplina da USP: 3 letras + 4 dígitos (MAC2166) ou só dígitos (2000101). */
export const codigoDisciplinaSchema = z.string().regex(/^[A-Z0-9]{3,10}$/, { error: 'Código de disciplina inválido.' });

export const disciplinaSchema = z
  .strictObject({
    id: idSchema,
    periodoId: idSchema,
    codigo: codigoDisciplinaSchema.optional(),
    nome: textoCurto(160),
    creditos: z.strictObject({
      aula: z.int().min(0).max(60),
      trabalho: z.int().min(0).max(60),
    }),
    /** De onde veio: criada à mão, do JupiterWeb, do histórico, de um modelo ou da v1. */
    origem: z.enum(['manual', 'jupiter', 'historico', 'modelo', 'v1']),
    criterio: criterioSchema,
    avaliacoes: z.array(avaliacaoSchema).max(LIMITES.avaliacoesPorDisciplina),
    componentes: z.array(componenteSchema).max(LIMITES.componentesPorDisciplina).optional(),
    frequencia: frequenciaSchema.optional(),
  })
  .superRefine((disciplina, ctx) => {
    const composta = disciplina.criterio.estrategia.tipo === 'composta';
    if (!composta && disciplina.componentes !== undefined && disciplina.componentes.length > 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['componentes'],
        message: 'Só disciplinas com estratégia composta têm componentes.',
      });
    }
    const vistos = new Set<string>();
    const variaveis = new Set<string>();
    const conferir = (avaliacoes: readonly z.infer<typeof avaliacaoSchema>[], caminho: (string | number)[]) => {
      avaliacoes.forEach((avaliacao, i) => {
        if (vistos.has(avaliacao.id)) {
          ctx.addIssue({ code: 'custom', path: [...caminho, i, 'id'], message: 'Avaliação repetida.' });
        }
        vistos.add(avaliacao.id);
        if (avaliacao.variavel !== undefined) {
          const chave = avaliacao.variavel.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
          if (variaveis.has(chave)) {
            ctx.addIssue({ code: 'custom', path: [...caminho, i, 'variavel'], message: 'Variável repetida.' });
          }
          variaveis.add(chave);
        }
      });
    };
    conferir(disciplina.avaliacoes, ['avaliacoes']);
    disciplina.componentes?.forEach((componente, i) => {
      conferir(componente.avaliacoes, ['componentes', i, 'avaliacoes']);
    });
  });

export const periodoSchema = z.strictObject({
  id: idSchema,
  /** A USP foi fundada em 1934. */
  ano: z.int().min(1934).max(2100),
  tipo: z.enum(['primeiro_semestre', 'segundo_semestre', 'anual', 'outro']),
  rotulo: textoCurto(60).optional(),
  /** Semestre futuro, usado para simular a ponderada. */
  planejado: z.boolean().optional(),
});

export const blocoAulaSchema = z
  .strictObject({
    id: idSchema,
    disciplinaId: idSchema,
    dia: z.enum(['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab']),
    inicio: horarioSchema,
    fim: horarioSchema,
    sala: textoCurto(40).optional(),
    /** `false`: o horário existe na turma, mas não é aula da pessoa (ex.: outra turma de laboratório). */
    ativa: z.boolean(),
  })
  .refine((bloco) => bloco.fim > bloco.inicio, { error: 'O fim da aula precisa ser depois do início.', path: ['fim'] });

export const eventoSchema = z.strictObject({
  id: idSchema,
  data: dataSchema,
  tipo: z.enum(['prova', 'entrega', 'estudo']),
  disciplinaId: idSchema.optional(),
  titulo: textoCurto(120),
  descricao: textoLongo(1000).optional(),
});

/** Cenário de simulação salvo: notas hipotéticas de uma disciplina. */
export const cenarioSchema = z.strictObject({
  id: idSchema,
  nome: textoCurto(80),
  disciplinaId: idSchema,
  notas: z
    .record(
      idSchema.refine((id) => !CHAVES_PROIBIDAS.has(id)),
      z.number().min(0).max(1000),
    )
    .refine((notas) => Object.keys(notas).length <= LIMITES.avaliacoesPorDisciplina, { error: 'Notas demais.' }),
});

/** Só o necessário para filtrar o catálogo. Nada de nome, e-mail ou número USP. */
export const perfilSchema = z.strictObject({
  curso: z
    .strictObject({
      nome: textoCurto(160),
      codigo: z
        .string()
        .regex(/^[0-9A-Za-z-]{1,20}$/)
        .optional(),
    })
    .optional(),
  anoIngresso: z.int().min(1934).max(2100).optional(),
});

export const dadosSchema = z
  .strictObject({
    perfil: perfilSchema.optional(),
    periodos: z.array(periodoSchema).max(LIMITES.periodos),
    disciplinas: z.array(disciplinaSchema).max(LIMITES.disciplinas),
    blocos: z.array(blocoAulaSchema).max(LIMITES.blocos),
    eventos: z.array(eventoSchema).max(LIMITES.eventos),
    cenarios: z.array(cenarioSchema).max(LIMITES.cenarios),
  })
  .superRefine((dados, ctx) => {
    const unicos = (lista: readonly { id: string }[], colecao: string): Set<string> => {
      const ids = new Set<string>();
      lista.forEach((item, i) => {
        if (ids.has(item.id)) ctx.addIssue({ code: 'custom', path: [colecao, i, 'id'], message: 'Id repetido.' });
        ids.add(item.id);
      });
      return ids;
    };
    const periodos = unicos(dados.periodos, 'periodos');
    const disciplinas = unicos(dados.disciplinas, 'disciplinas');
    unicos(dados.blocos, 'blocos');
    unicos(dados.eventos, 'eventos');
    unicos(dados.cenarios, 'cenarios');

    const faltando = (caminho: (string | number)[], oQue: string) =>
      ctx.addIssue({ code: 'custom', path: caminho, message: `${oQue} não existe.` });

    dados.disciplinas.forEach((d, i) => {
      if (!periodos.has(d.periodoId)) faltando(['disciplinas', i, 'periodoId'], 'Período');
    });
    dados.blocos.forEach((b, i) => {
      if (!disciplinas.has(b.disciplinaId)) faltando(['blocos', i, 'disciplinaId'], 'Disciplina');
    });
    dados.eventos.forEach((e, i) => {
      if (e.disciplinaId !== undefined && !disciplinas.has(e.disciplinaId)) {
        faltando(['eventos', i, 'disciplinaId'], 'Disciplina');
      }
    });
    const avaliacoesPorDisciplina = new Map(
      dados.disciplinas.map((d) => [
        d.id,
        new Set([...d.avaliacoes, ...(d.componentes ?? []).flatMap((c) => c.avaliacoes)].map((a) => a.id)),
      ]),
    );
    dados.cenarios.forEach((c, i) => {
      const avaliacoes = avaliacoesPorDisciplina.get(c.disciplinaId);
      if (avaliacoes === undefined) {
        faltando(['cenarios', i, 'disciplinaId'], 'Disciplina');
        return;
      }
      for (const id of Object.keys(c.notas)) {
        if (!avaliacoes.has(id)) faltando(['cenarios', i, 'notas', id], 'Avaliação');
      }
    });
  });

export type AvaliacaoDados = z.infer<typeof avaliacaoSchema>;
export type CriterioDados = z.infer<typeof criterioSchema>;
export type ComponenteDados = z.infer<typeof componenteSchema>;
export type DisciplinaDados = z.infer<typeof disciplinaSchema>;
export type PeriodoDados = z.infer<typeof periodoSchema>;
export type BlocoAulaDados = z.infer<typeof blocoAulaSchema>;
export type EventoDados = z.infer<typeof eventoSchema>;
export type CenarioDados = z.infer<typeof cenarioSchema>;
export type PerfilDados = z.infer<typeof perfilSchema>;
export type Dados = z.infer<typeof dadosSchema>;
