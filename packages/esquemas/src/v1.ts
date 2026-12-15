/**
 * Migração do backup da v1 (site antigo) para o formato da v2.
 *
 * Princípio: a mesma disciplina, com as mesmas notas, deve dar a mesma média
 * que dava na v1. Onde a v1 tinha um defeito, a v2 corrige e avisa.
 * Tudo o que fica para trás (funções removidas, dados de colegas) vira aviso.
 */
import { compilarFormula } from '@gerenciador/motor-notas';
import { z } from 'zod';
import type {
  AvaliacaoDados,
  BlocoAulaDados,
  ComponenteDados,
  CriterioDados,
  Dados,
  DisciplinaDados,
  EventoDados,
  PeriodoDados,
} from './dominio.ts';

export interface Aviso {
  readonly codigo: string;
  readonly mensagem: string;
}

export interface OpcoesMigracao {
  /** Gera ids novos. Padrão: `crypto.randomUUID()`. Injetável para testes. */
  readonly gerarId?: () => string;
  /** Data de referência (ano do período, quando a v1 não diz). Padrão: agora. */
  readonly agora?: Date;
}

// ---------------------------------------------------------------------------
// Formato da v1, lido com tolerância: só os campos que importam são checados.
// ---------------------------------------------------------------------------

const numeroOuTexto = z.union([z.number(), z.string().max(40), z.null(), z.boolean()]).optional();
const textoV1 = z.string().max(2000).optional();
const idV1 = z.union([z.string().max(200), z.number()]).optional();

const avaliacaoV1 = z.looseObject({
  id: idV1,
  nome: textoV1,
  tipo: textoV1,
  nota: numeroOuTexto,
  nota_maxima: numeroOuTexto,
  peso: numeroOuTexto,
  data: textoV1,
  date: textoV1,
  salva: z.boolean().optional(),
});

const configV1 = z
  .looseObject({
    escala: numeroOuTexto,
    regra_aprovacao: z.looseObject({ limite: numeroOuTexto }).nullable().optional(),
    arredondamento_decimais: numeroOuTexto,
    descartar_menor_atividades: z.union([z.boolean(), z.number(), z.string().max(10), z.null()]).optional(),
    missing_as_zero: z.boolean().nullable().optional(),
    modo_calculo: textoV1,
    pesos_por_tipo: z.record(z.string().max(60), numeroOuTexto).nullable().optional(),
    formula_personalizada: z
      .looseObject({
        tipo: textoV1,
        condicao: textoV1,
        formula_se_verdadeiro: textoV1,
        formula_se_falso: textoV1,
      })
      .nullable()
      .optional(),
    peso_subdisciplinas: numeroOuTexto,
    peso_provas_gerais: numeroOuTexto,
    peso_provas_integradoras: numeroOuTexto,
  })
  .nullable()
  .optional();

const disciplinaV1 = z.looseObject({
  id: idV1,
  nome: textoV1,
  creditos: numeroOuTexto,
  tipo_disciplina: textoV1,
  config: configV1,
  avaliacoes: z.array(avaliacaoV1).max(500).nullable().optional(),
  subdisciplinas: z
    .array(
      z.looseObject({
        id: idV1,
        nome: textoV1,
        creditos: numeroOuTexto,
        config: z.looseObject({ descartar_menor_atividades: z.unknown().optional() }).nullable().optional(),
        avaliacoes: z.array(avaliacaoV1).max(500).nullable().optional(),
      }),
    )
    .max(50)
    .nullable()
    .optional(),
  provas_integradoras: z
    .array(z.looseObject({ id: idV1, nome: textoV1, nota: numeroOuTexto, nota_maxima: numeroOuTexto }))
    .max(50)
    .nullable()
    .optional(),
});

const semestreV1 = z.looseObject({
  id: idV1,
  nome: textoV1,
  disciplinas: z.array(disciplinaV1).max(500).nullable().optional(),
});

const aulaV1 = z.looseObject({
  disciplinaId: idV1,
  sala: textoV1,
  active: z.boolean().optional(),
});

const slotV1 = z.looseObject({
  id: idV1,
  inicio: textoV1,
  fim: textoV1,
  aulas: z.record(z.string().max(20), aulaV1.nullable()).nullable().optional(),
});

const eventoV1 = z.looseObject({
  id: idV1,
  date: textoV1,
  tipo: textoV1,
  disciplinaId: idV1.nullable(),
  titulo: textoV1,
  descricao: z.string().max(10_000).optional(),
});

export const backupV1Schema = z.looseObject({
  semestres: z.array(semestreV1).max(200).optional(),
  disciplinas: z.array(disciplinaV1).max(2000).optional(),
  eventosCalendario: z.array(eventoV1).max(20_000).nullable().optional(),
  gradeHoraria: z.record(z.string().max(200), z.array(slotV1).max(500).nullable()).nullable().optional(),
  atividadesExtensao: z.array(z.unknown()).max(20_000).nullable().optional(),
  trabalhos: z.array(z.unknown()).max(20_000).nullable().optional(),
  simulacoesSalvas: z.array(z.unknown()).max(20_000).nullable().optional(),
});

export type BackupV1 = z.infer<typeof backupV1Schema>;
type DisciplinaV1 = z.infer<typeof disciplinaV1>;
type AvaliacaoV1 = z.infer<typeof avaliacaoV1>;
type ConfigV1 = NonNullable<z.infer<typeof configV1>>;

/** Parece um backup da v1? (tem `semestres` ou o formato antigo com `disciplinas`). */
export function pareceBackupV1(valor: unknown): boolean {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) return false;
  const objeto = valor as Record<string, unknown>;
  return Array.isArray(objeto.semestres) || Array.isArray(objeto.disciplinas);
}

// ---------------------------------------------------------------------------
// Conversões de valores, com a mesma leitura que a v1 fazia.
// ---------------------------------------------------------------------------

/** `safeParseFloat` da v1: vazio vira 0, inválido vira 0, arredonda em 2 casas. */
function numeroV1(valor: unknown): number {
  if (valor === null || valor === undefined || valor === '') return 0;
  const numero = Number(valor);
  if (Number.isNaN(numero)) return 0;
  return Math.round(numero * 100) / 100;
}

/** Nota da v1: vazio é "sem nota"; o resto é lido como a v1 lia. */
function notaV1(valor: unknown): number | null {
  if (valor === null || valor === undefined || valor === '') return null;
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return null;
  return Math.round(numero * 100) / 100;
}

/** Prende o número na faixa aceita pela v2 (valores absurdos da v1 não quebram a importação). */
function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.min(Math.max(valor, minimo), maximo);
}

/** Escala da v1 (`escala || 10`); valores não positivos, que a v1 não tratava, viram 10. */
function escalaV1(valor: unknown): number {
  const escala = numeroV1(valor);
  return escala > 0 ? Math.min(escala, 1000) : 10;
}

function texto(valor: unknown, maximo: number, padrao: string): string {
  if (typeof valor !== 'string' && typeof valor !== 'number') return padrao;
  // Remove caracteres de controle e espaços repetidos.
  const limpo = String(valor)
    .replace(/\p{Cc}+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return limpo === '' ? padrao : limpo.slice(0, maximo);
}

function data(valor: unknown): string | undefined {
  if (typeof valor !== 'string') return undefined;
  const resultado = z.iso.date().safeParse(valor.slice(0, 10));
  return resultado.success ? resultado.data : undefined;
}

function horario(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  const partes = /^(\d{1,2}):(\d{2})$/.exec(valor.trim());
  if (!partes) return null;
  const [hora, minuto] = [Number(partes[1]), Number(partes[2])];
  if (hora > 23 || minuto > 59) return null;
  return `${String(hora).padStart(2, '0')}:${String(minuto).padStart(2, '0')}`;
}

function codigoUsp(valor: unknown): string | undefined {
  if (typeof valor !== 'string' && typeof valor !== 'number') return undefined;
  const codigo = String(valor).trim().toUpperCase();
  return /^[A-Z]{3}\d{4}$/.test(codigo) || /^\d{7}$/.test(codigo) ? codigo : undefined;
}

function idPadrao(): string {
  const cripto = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (cripto?.randomUUID === undefined) throw new Error('crypto.randomUUID indisponível; informe gerarId.');
  return cripto.randomUUID();
}

// ---------------------------------------------------------------------------
// Migração
// ---------------------------------------------------------------------------

class Migrador {
  private readonly gerarId: () => string;
  private readonly agora: Date;
  private readonly avisos = new Map<string, { mensagem: (n: number) => string; vezes: number }>();

  constructor(opcoes: OpcoesMigracao) {
    this.gerarId = opcoes.gerarId ?? idPadrao;
    this.agora = opcoes.agora ?? new Date();
  }

  avisar(codigo: string, mensagem: (vezes: number) => string, vezes = 1): void {
    const atual = this.avisos.get(codigo);
    if (atual) atual.vezes += vezes;
    else this.avisos.set(codigo, { mensagem, vezes });
  }

  listarAvisos(): Aviso[] {
    return [...this.avisos].map(([codigo, { mensagem, vezes }]) => ({ codigo, mensagem: mensagem(vezes) }));
  }

  novoId(): string {
    return this.gerarId();
  }

  periodo(id: unknown, nome: unknown): PeriodoDados {
    const textoId = typeof id === 'string' || typeof id === 'number' ? String(id) : '';
    const textoNome = typeof nome === 'string' ? nome : '';
    const novo = this.novoId();
    const porId = /^(\d{4})-(1|2|anual)$/i.exec(textoId);
    if (porId) {
      const tipo = porId[2] === '1' ? 'primeiro_semestre' : porId[2] === '2' ? 'segundo_semestre' : 'anual';
      const periodo: PeriodoDados = { id: novo, ano: Number(porId[1]), tipo };
      return tipo === 'anual' ? { ...periodo, rotulo: texto(textoNome, 60, 'Anual') } : periodo;
    }
    const porNome = /([12])\s*º?\s*semestre\D*(\d{4})/i.exec(textoNome);
    if (porNome) {
      return {
        id: novo,
        ano: Number(porNome[2]),
        tipo: porNome[1] === '1' ? 'primeiro_semestre' : 'segundo_semestre',
      };
    }
    const ano = /(19[3-9]\d|20\d{2}|2100)/.exec(`${textoId} ${textoNome}`);
    return {
      id: novo,
      ano: ano ? Number(ano[1]) : this.agora.getFullYear(),
      tipo: /anual/i.test(`${textoId} ${textoNome}`) ? 'anual' : 'outro',
      rotulo: texto(textoNome || textoId, 60, 'Semestre importado'),
    };
  }

  avaliacao(v1: AvaliacaoV1): AvaliacaoDados {
    const notaMaximaV1 = notaV1(v1.nota_maxima);
    const peso = numeroV1(v1.peso);
    if (v1.peso !== undefined && v1.peso !== null && v1.peso !== '' && Number.isNaN(Number(v1.peso))) {
      this.avisar('peso_invalido', (n) => `${n} peso(s) inválido(s) viraram 0, como a v1 calculava.`);
    }
    const nota = notaV1(v1.nota);
    const avaliacao: AvaliacaoDados = {
      id: this.novoId(),
      nome: texto(v1.nome, 80, 'Avaliação'),
      tipo: texto(v1.tipo, 40, 'Outros'),
      nota: nota === null ? null : Math.min(Math.max(nota, 0), 1000),
      peso: Math.min(Math.max(peso, 0), 1000),
    };
    const dataAvaliacao = data(v1.data) ?? data(v1.date);
    return {
      ...avaliacao,
      // A v1 usava a escala quando a nota máxima era 0 ou vazia; a v2 faz o mesmo quando ela falta.
      ...(notaMaximaV1 !== null && notaMaximaV1 > 0 ? { notaMaxima: Math.min(notaMaximaV1, 1000) } : {}),
      ...(v1.salva === false ? { ativa: false } : {}),
      ...(dataAvaliacao === undefined ? {} : { data: dataAvaliacao }),
    };
  }

  /** Quantas menores notas descartar, lido como a v1: número é a quantidade; outro valor "verdadeiro" é 1. */
  quantidadeDescarte(valor: unknown): number {
    if (!valor) return 0;
    if (typeof valor !== 'number') return 1;
    return Number.isFinite(valor) && valor >= 1 ? Math.min(Math.trunc(valor), 20) : 0;
  }

  /** A v1 descartava qualquer tipo que contivesse "atividade"; a v2 lista os tipos. */
  tiposDeAtividade(avaliacoes: readonly AvaliacaoDados[]): string[] {
    const tipos = new Set(['Atividade']);
    for (const a of avaliacoes) if (a.tipo.toLowerCase().includes('atividade')) tipos.add(a.tipo);
    return [...tipos].slice(0, 10);
  }

  criterioSimples(
    config: ConfigV1 | null | undefined,
    avaliacoes: readonly AvaliacaoDados[],
    nome: string,
  ): CriterioDados {
    const c = config ?? {};
    const escala = escalaV1(c.escala);
    const limite = c.regra_aprovacao ? notaV1(c.regra_aprovacao.limite) : 5;
    if (limite === null) {
      this.avisar('nota_minima_ausente', (n) => `${n} disciplina(s) sem nota mínima definida ficaram com 5.`);
    }
    const casas = Math.trunc(numeroV1(c.arredondamento_decimais)) || 2;
    if (casas > 4)
      this.avisar('casas_decimais', (n) => `${n} disciplina(s) tinham mais de 4 casas decimais; ficaram com 4.`);
    const descarte = this.quantidadeDescarte(c.descartar_menor_atividades);
    const descartarMenores =
      descarte > 0 ? { descartarMenores: { quantidade: descarte, tipos: this.tiposDeAtividade(avaliacoes) } } : {};

    const base = {
      escala,
      notaMinima: limitar(limite ?? 5, 0, 1000),
      casasDecimais: limitar(casas, 0, 4),
      margemAtencao: 0.9,
    };

    if (c.modo_calculo === 'por_tipo') {
      if (c.missing_as_zero) {
        this.avisar(
          'faltante_por_tipo',
          (n) =>
            `${n} disciplina(s) no modo por tipo tinham "faltante conta como zero" ligado, mas a v1 ignorava essa opção nesse modo. Ela ficou desligada para a média não mudar.`,
        );
      }
      const pesosV1 = c.pesos_por_tipo ?? { Prova: 1, Atividade: 1, Trabalho: 1 };
      const pesosPorTipo: Record<string, number> = {};
      for (const [tipo, peso] of Object.entries(pesosV1).slice(0, 20)) {
        const nomeTipo = texto(tipo, 40, '');
        if (nomeTipo === '' || ['__proto__', 'constructor', 'prototype'].includes(nomeTipo)) continue;
        // A v1 lia `peso || 1`: zero ou vazio valiam 1.
        pesosPorTipo[nomeTipo] = limitar(numeroV1(peso) || 1, 0, 1000);
      }
      return { ...base, estrategia: { tipo: 'porTipo', pesosPorTipo, ...descartarMenores } };
    }

    if (c.modo_calculo === 'personalizado') {
      const expressao = this.formula(c.formula_personalizada ?? null, nome);
      if (expressao !== null) return { ...base, estrategia: { tipo: 'formula', expressao } };
    }

    return {
      ...base,
      estrategia: { tipo: 'ponderada', ...descartarMenores, ...(c.missing_as_zero ? { faltanteComoZero: true } : {}) },
    };
  }

  /** Converte a fórmula da v1 (simples ou condicional) para a linguagem da v2. */
  formula(f: ConfigV1['formula_personalizada'], nome: string): string | null {
    const verdadeiro = (f?.formula_se_verdadeiro ?? '').trim();
    const falso = (f?.formula_se_falso ?? '').trim();
    const condicao = (f?.condicao ?? '').trim();
    if (f?.tipo === 'condicional' && condicao !== '') {
      const completa = `se(${condicao}; ${verdadeiro}; ${falso})`;
      if (compilarFormula(completa).ok) return completa;
      if (!compilarFormula(`se(${condicao}; 0; 0)`).ok && falso !== '') {
        // Condição que a v2 não entende: a v1 tratava erro na condição como "falso".
        this.avisar(
          'condicao_invalida',
          (n) =>
            `A condição da fórmula de ${n === 1 ? `"${nome}"` : `${n} disciplinas`} não era válida e a v1 sempre usava a fórmula do "senão". Mantivemos esse comportamento; revise a fórmula.`,
        );
        return falso;
      }
      return completa;
    }
    if (f?.tipo !== 'simples' && f?.tipo !== 'condicional' && verdadeiro !== '') {
      this.avisar(
        'formula_sem_tipo',
        (n) => `${n} fórmula(s) sem tipo definido (a v1 não calculava a média) foram importadas como fórmula simples.`,
      );
    }
    if (verdadeiro === '') {
      this.avisar('formula_vazia', (n) => `${n} disciplina(s) com fórmula vazia passaram a usar a média ponderada.`);
      return null;
    }
    return verdadeiro;
  }

  disciplinaAnual(v1: DisciplinaV1, periodoId: string): DisciplinaDados {
    const config = v1.config ?? {};
    const escala = escalaV1(config.escala);
    const componentes: ComponenteDados[] = (v1.subdisciplinas ?? []).slice(0, 12).map((sub) => {
      const avaliacoes = (sub.avaliacoes ?? []).slice(0, 60).map((a) => this.avaliacao(a));
      const descarte = this.quantidadeDescarte(sub.config?.descartar_menor_atividades);
      return {
        id: this.novoId(),
        nome: texto(sub.nome, 160, 'Componente'),
        creditos: limitar(numeroV1(sub.creditos), 0, 60),
        estrategia: {
          tipo: 'ponderada',
          ...(descarte > 0
            ? { descartarMenores: { quantidade: descarte, tipos: this.tiposDeAtividade(avaliacoes) } }
            : {}),
        },
        avaliacoes,
      };
    });
    const gerais: AvaliacaoDados[] = (v1.provas_integradoras ?? []).slice(0, 60).map((pi) => {
      const maxima = notaV1(pi.nota_maxima);
      if (maxima !== null && maxima !== escala) {
        this.avisar(
          'prova_integradora_escala',
          (n) =>
            `${n} prova(s) integradora(s) tinham nota máxima diferente da escala; a v1 ignorava esse valor, e a v2 também.`,
        );
      }
      const nota = pi.nota === null || pi.nota === undefined ? null : Number.parseFloat(String(pi.nota));
      return {
        id: this.novoId(),
        nome: texto(pi.nome, 80, 'Prova integradora'),
        tipo: 'Prova integradora',
        nota: nota === null || !Number.isFinite(nota) ? null : Math.min(Math.max(nota, 0), 1000),
        peso: 1,
      };
    });
    return {
      id: this.novoId(),
      periodoId,
      ...(codigoUsp(v1.id) === undefined ? {} : { codigo: codigoUsp(v1.id) }),
      nome: texto(v1.nome, 160, 'Disciplina anual'),
      creditos: { aula: Math.min(Math.max(Math.trunc(numeroV1(v1.creditos)), 0), 60), trabalho: 0 },
      origem: 'v1',
      criterio: {
        escala,
        // A v1 aprovava a anual com média >= 5, sem faixa de atenção, com 2 casas.
        notaMinima: 5,
        casasDecimais: 2,
        margemAtencao: 1,
        estrategia: {
          tipo: 'composta',
          pesoComponentes: limitar(numeroV1(config.peso_subdisciplinas) || 60, 0, 1000),
          pesoGerais: limitar(
            numeroV1(config.peso_provas_gerais) || numeroV1(config.peso_provas_integradoras) || 40,
            0,
            1000,
          ),
        },
      },
      avaliacoes: gerais,
      componentes,
    };
  }

  disciplina(v1: DisciplinaV1, periodoId: string): DisciplinaDados {
    if (v1.tipo_disciplina === 'anual') return this.disciplinaAnual(v1, periodoId);
    const nome = texto(v1.nome, 160, 'Disciplina sem nome');
    const avaliacoes = (v1.avaliacoes ?? []).slice(0, 60).map((a) => this.avaliacao(a));
    if ((v1.avaliacoes?.length ?? 0) > 60) {
      this.avisar(
        'avaliacoes_demais',
        (n) => `${n} disciplina(s) tinham mais de 60 avaliações; ficaram as 60 primeiras.`,
      );
    }
    const creditos = numeroV1(v1.creditos);
    return {
      id: this.novoId(),
      periodoId,
      ...(codigoUsp(v1.id) === undefined ? {} : { codigo: codigoUsp(v1.id) }),
      nome,
      creditos: { aula: Math.min(Math.max(Math.trunc(creditos), 0), 60), trabalho: 0 },
      origem: 'v1',
      criterio: this.criterioSimples(v1.config, avaliacoes, nome),
      avaliacoes,
    };
  }
}

const DIAS: Readonly<Record<string, BlocoAulaDados['dia']>> = {
  dom: 'dom',
  seg: 'seg',
  ter: 'ter',
  qua: 'qua',
  qui: 'qui',
  sex: 'sex',
  sab: 'sab',
};

const TIPO_EVENTO: Readonly<Record<string, EventoDados['tipo']>> = {
  prova: 'prova',
  atividade: 'entrega',
  entrega: 'entrega',
  estudo: 'estudo',
};

/**
 * Converte um backup da v1 (já validado por `backupV1Schema`) para os dados da v2.
 * Ids são novos; as referências (grade, calendário) são remapeadas.
 */
export function migrarV1(v1: BackupV1, opcoes: OpcoesMigracao = {}): { dados: Dados; avisos: Aviso[] } {
  const m = new Migrador(opcoes);

  const semestres =
    v1.semestres ??
    (v1.disciplinas ? [{ id: 'importado', nome: 'Semestre importado', disciplinas: v1.disciplinas }] : []);

  const periodos: PeriodoDados[] = [];
  const disciplinas: DisciplinaDados[] = [];
  /** id do semestre na v1 → (id da disciplina na v1 → id novo). */
  const porSemestre = new Map<string, Map<string, string>>();
  /** id da disciplina na v1 → id novo (a última ocorrência vence, para o calendário). */
  const global = new Map<string, string>();

  for (const semestre of semestres.slice(0, 40)) {
    const periodo = m.periodo(semestre.id, semestre.nome);
    periodos.push(periodo);
    const mapa = new Map<string, string>();
    porSemestre.set(String(semestre.id ?? ''), mapa);
    for (const disciplinaV1 of (semestre.disciplinas ?? []).slice(0, 400 - disciplinas.length)) {
      const disciplina = m.disciplina(disciplinaV1, periodo.id);
      disciplinas.push(disciplina);
      if (disciplinaV1.id !== undefined) {
        const idV1 = String(disciplinaV1.id);
        if (global.has(idV1)) {
          m.avisar(
            'disciplina_repetida',
            (n) => `${n} disciplina(s) aparecem em mais de um semestre; o calendário ficou ligado à mais recente.`,
          );
        }
        mapa.set(idV1, disciplina.id);
        global.set(idV1, disciplina.id);
      }
    }
  }
  if ((v1.semestres?.length ?? 0) > 40)
    m.avisar('periodos_demais', () => 'Só os 40 primeiros semestres foram importados.');

  const blocos: BlocoAulaDados[] = [];
  let blocosIgnorados = 0;
  for (const [semestreId, slots] of Object.entries(v1.gradeHoraria ?? {})) {
    const mapa = porSemestre.get(semestreId);
    for (const slot of slots ?? []) {
      const inicio = horario(slot.inicio);
      const fim = horario(slot.fim);
      for (const [diaV1, aula] of Object.entries(slot.aulas ?? {})) {
        if (aula === null || aula === undefined) continue;
        const disciplinaId = mapa?.get(String(aula.disciplinaId ?? ''));
        const dia = DIAS[diaV1];
        if (disciplinaId === undefined || dia === undefined || inicio === null || fim === null || fim <= inicio) {
          blocosIgnorados += 1;
          continue;
        }
        if (blocos.length >= 600) {
          blocosIgnorados += 1;
          continue;
        }
        const sala = texto(aula.sala, 40, '');
        blocos.push({
          id: m.novoId(),
          disciplinaId,
          dia,
          inicio,
          fim,
          ...(sala === '' ? {} : { sala }),
          ativa: aula.active !== false,
        });
      }
    }
  }
  if (blocosIgnorados > 0) {
    m.avisar(
      'grade_incompleta',
      (n) => `${n} horário(s) da grade sem disciplina, dia ou horário válido foram ignorados.`,
      blocosIgnorados,
    );
  }

  const eventos: EventoDados[] = [];
  let eventosIgnorados = 0;
  for (const eventoV1 of v1.eventosCalendario ?? []) {
    const dataEvento = data(eventoV1.date);
    const tipo = TIPO_EVENTO[String(eventoV1.tipo ?? '')];
    if (dataEvento === undefined || tipo === undefined || eventos.length >= 3000) {
      eventosIgnorados += 1;
      continue;
    }
    const disciplinaId =
      eventoV1.disciplinaId === undefined || eventoV1.disciplinaId === null || eventoV1.disciplinaId === ''
        ? undefined
        : global.get(String(eventoV1.disciplinaId));
    const descricao = typeof eventoV1.descricao === 'string' ? eventoV1.descricao.trim().slice(0, 1000) : '';
    const titulo = texto(eventoV1.titulo, 120, tipo === 'prova' ? 'Prova' : tipo === 'entrega' ? 'Entrega' : 'Estudo');
    eventos.push({
      id: m.novoId(),
      data: dataEvento,
      tipo,
      ...(disciplinaId === undefined ? {} : { disciplinaId }),
      titulo,
      ...(descricao === '' ? {} : { descricao: descricao.replace(/(?!\n)\p{Cc}/gu, '') }),
    });
  }
  if (eventosIgnorados > 0) {
    m.avisar(
      'calendario_incompleto',
      (n) => `${n} evento(s) do calendário sem data ou tipo válido foram ignorados.`,
      eventosIgnorados,
    );
  }

  const contar = (lista: readonly unknown[] | null | undefined) => lista?.length ?? 0;
  if (contar(v1.atividadesExtensao) > 0) {
    m.avisar(
      'extensao_removida',
      (n) => `${n} atividade(s) extensionista(s) não foram importadas: essa função saiu da v2.`,
      contar(v1.atividadesExtensao),
    );
  }
  if (contar(v1.trabalhos) > 0) {
    m.avisar(
      'trabalhos_removidos',
      (n) =>
        `${n} trabalho(s) em grupo não foram importados: a função saiu da v2 e guardava nome e número USP de colegas.`,
      contar(v1.trabalhos),
    );
  }
  if (contar(v1.simulacoesSalvas) > 0) {
    m.avisar(
      'simulacoes_removidas',
      (n) => `${n} simulação(ões) salva(s) não foram importadas; na v2 elas viram cenários, que você pode recriar.`,
      contar(v1.simulacoesSalvas),
    );
  }

  return {
    dados: { periodos, disciplinas, blocos, eventos, cenarios: [] },
    avisos: m.listarAvisos(),
  };
}
