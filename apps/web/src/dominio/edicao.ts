import type { AvaliacaoDados, ComponenteDados, CriterioDados, DisciplinaDados } from '@gerenciador/esquemas';
import { chaveDoTipo, GRUPOS_PADRAO, montarVariaveis, validarFormula } from '@gerenciador/motor-notas';
import { iguais } from '../utilidades/igualdade.ts';

/*
 * Mudanças numa disciplina, como funções puras: recebem a disciplina e devolvem
 * uma nova, sem tocar na original. O repositório aplica essas funções dentro de
 * uma transação, sobre a versão mais nova do banco.
 */

export type Estrategia = CriterioDados['estrategia'];
export type EstrategiaSimples = ComponenteDados['estrategia'];
export type TipoDeEstrategia = Estrategia['tipo'];
export type TipoSimples = EstrategiaSimples['tipo'];

/** Onde a avaliação está: na lista geral (`componenteId` ausente) ou numa parte. */
export interface PosicaoDaAvaliacao {
  readonly avaliacao: AvaliacaoDados;
  readonly indice: number;
  readonly componenteId?: string;
}

export function encontrarAvaliacao(disciplina: DisciplinaDados, id: string): PosicaoDaAvaliacao | undefined {
  const indice = disciplina.avaliacoes.findIndex((a) => a.id === id);
  const geral = disciplina.avaliacoes[indice];
  if (geral) return { avaliacao: geral, indice };
  for (const componente of disciplina.componentes ?? []) {
    const i = componente.avaliacoes.findIndex((a) => a.id === id);
    const avaliacao = componente.avaliacoes[i];
    if (avaliacao) return { avaliacao, indice: i, componenteId: componente.id };
  }
  return undefined;
}

/** Todas as avaliações: as gerais e as de cada parte. */
export function todasAsAvaliacoes(disciplina: DisciplinaDados): AvaliacaoDados[] {
  return [...disciplina.avaliacoes, ...(disciplina.componentes ?? []).flatMap((c) => c.avaliacoes)];
}

/** Aplica `f` a cada avaliação (gerais e das partes); `null` remove. */
function mapearAvaliacoes(
  disciplina: DisciplinaDados,
  f: (avaliacao: AvaliacaoDados) => AvaliacaoDados | null,
): DisciplinaDados {
  const mapear = (lista: readonly AvaliacaoDados[]) =>
    lista.flatMap((avaliacao) => {
      const nova = f(avaliacao);
      return nova === null ? [] : [nova];
    });
  return {
    ...disciplina,
    avaliacoes: mapear(disciplina.avaliacoes),
    ...(disciplina.componentes === undefined
      ? {}
      : { componentes: disciplina.componentes.map((c) => ({ ...c, avaliacoes: mapear(c.avaliacoes) })) }),
  };
}

export function definirNota(disciplina: DisciplinaDados, id: string, nota: number | null): DisciplinaDados {
  return mapearAvaliacoes(disciplina, (a) => (a.id === id ? { ...a, nota } : a));
}

/** Troca a avaliação de mesmo id, onde quer que ela esteja. */
export function substituirAvaliacao(disciplina: DisciplinaDados, avaliacao: AvaliacaoDados): DisciplinaDados {
  return mapearAvaliacoes(disciplina, (a) => (a.id === avaliacao.id ? avaliacao : a));
}

/** Liga ou desliga a avaliação do cálculo, sem apagá-la. */
export function alternarAtiva(disciplina: DisciplinaDados, id: string): DisciplinaDados {
  return mapearAvaliacoes(disciplina, (a) => {
    if (a.id !== id) return a;
    if (a.ativa === false) {
      const { ativa: _ligada, ...resto } = a;
      return resto;
    }
    return { ...a, ativa: false };
  });
}

export function removerAvaliacao(disciplina: DisciplinaDados, id: string): DisciplinaDados {
  return mapearAvaliacoes(disciplina, (a) => (a.id === id ? null : a));
}

function inserir<T>(lista: readonly T[], item: T, indice: number): T[] {
  const copia = [...lista];
  copia.splice(Math.max(0, Math.min(indice, copia.length)), 0, item);
  return copia;
}

/**
 * Põe a avaliação na lista geral ou na parte indicada, na posição pedida (no
 * fim, por padrão). Se a parte não existe mais, vai para a lista geral.
 */
export function adicionarAvaliacao(
  disciplina: DisciplinaDados,
  avaliacao: AvaliacaoDados,
  destino: { readonly componenteId?: string | undefined; readonly indice?: number | undefined } = {},
): DisciplinaDados {
  const { componenteId, indice = Number.POSITIVE_INFINITY } = destino;
  const parte = componenteId === undefined ? undefined : disciplina.componentes?.find((c) => c.id === componenteId);
  if (parte === undefined) {
    return { ...disciplina, avaliacoes: inserir(disciplina.avaliacoes, avaliacao, indice) };
  }
  return {
    ...disciplina,
    componentes: (disciplina.componentes ?? []).map((c) =>
      c.id === parte.id ? { ...c, avaliacoes: inserir(c.avaliacoes, avaliacao, indice) } : c,
    ),
  };
}

export function adicionarComponente(disciplina: DisciplinaDados, componente: ComponenteDados): DisciplinaDados {
  return { ...disciplina, componentes: [...(disciplina.componentes ?? []), componente] };
}

/** Muda nome e créditos da parte; as avaliações e o critério dela continuam. */
export function editarComponente(
  disciplina: DisciplinaDados,
  id: string,
  dados: { readonly nome: string; readonly creditos: number },
): DisciplinaDados {
  return {
    ...disciplina,
    componentes: (disciplina.componentes ?? []).map((c) => (c.id === id ? { ...c, ...dados } : c)),
  };
}

/** Tira a parte (com as avaliações dela). */
export function removerComponente(disciplina: DisciplinaDados, id: string): DisciplinaDados {
  return { ...disciplina, componentes: (disciplina.componentes ?? []).filter((c) => c.id !== id) };
}

/** Devolve uma parte apagada à posição em que estava. */
export function devolverComponente(
  disciplina: DisciplinaDados,
  componente: ComponenteDados,
  indice: number,
): DisciplinaDados {
  return { ...disciplina, componentes: inserir(disciplina.componentes ?? [], componente, indice) };
}

/** Tipos das avaliações, sem repetir (maiúsculas e acentos não contam), na ordem em que aparecem. */
export function tiposPresentes(avaliacoes: readonly AvaliacaoDados[]): string[] {
  const vistos = new Map<string, string>();
  for (const { tipo } of avaliacoes) {
    const chave = chaveDoTipo(tipo);
    if (!vistos.has(chave)) vistos.set(chave, tipo);
  }
  return [...vistos.values()];
}

/** Fórmula inicial com as médias de grupo que existem: "P", "media(P; E)"... */
export function formulaInicial(avaliacoes: readonly AvaliacaoDados[]): string {
  const grupos = [
    ['P', 'Prova'],
    ['E', 'Atividade'],
    ['T', 'Trabalho'],
  ] as const;
  const presentes = new Set(avaliacoes.map((a) => chaveDoTipo(a.tipo)));
  const usados = grupos.filter(([, tipo]) => presentes.has(chaveDoTipo(tipo))).map(([nome]) => nome);
  if (usados.length === 0) return 'P';
  if (usados.length === 1) return usados[0] ?? 'P';
  return `media(${usados.join('; ')})`;
}

/**
 * Estratégia nova de outro tipo, aproveitando o que dá da anterior: descarte e
 * "sem nota conta como zero" passam entre ponderada e por tipo; a fórmula e os
 * pesos por tipo voltam se a pessoa já tinha escrito antes (`anteriores`).
 */
export function trocarTipoDeEstrategia(
  atual: EstrategiaSimples,
  tipo: TipoSimples,
  avaliacoes: readonly AvaliacaoDados[],
  anteriores?: Partial<Record<TipoSimples, EstrategiaSimples>>,
): EstrategiaSimples;
export function trocarTipoDeEstrategia(
  atual: Estrategia,
  tipo: TipoDeEstrategia,
  avaliacoes: readonly AvaliacaoDados[],
  anteriores?: Partial<Record<TipoDeEstrategia, Estrategia>>,
): Estrategia;
export function trocarTipoDeEstrategia(
  atual: Estrategia,
  tipo: TipoDeEstrategia,
  avaliacoes: readonly AvaliacaoDados[],
  anteriores: Partial<Record<TipoDeEstrategia, Estrategia>> = {},
): Estrategia {
  if (atual.tipo === tipo) return atual;
  const guardada = anteriores[tipo];
  if (guardada !== undefined) return guardada;
  const regras =
    atual.tipo === 'ponderada' || atual.tipo === 'porTipo'
      ? {
          ...(atual.descartarMenores ? { descartarMenores: atual.descartarMenores } : {}),
          ...(atual.faltanteComoZero ? { faltanteComoZero: true } : {}),
        }
      : {};
  switch (tipo) {
    case 'ponderada':
      return { tipo, ...regras };
    case 'porTipo':
      return { tipo, pesosPorTipo: Object.fromEntries(tiposPresentes(avaliacoes).map((t) => [t, 1])), ...regras };
    case 'formula':
      return { tipo, expressao: formulaInicial(avaliacoes) };
    case 'composta':
      // Padrão da v1 para a anual integrada: partes 60%, provas gerais 40%.
      return { tipo, pesoComponentes: 60, pesoGerais: 40 };
  }
}

/** Rascunho da aba Critério: o critério e a estratégia de cada parte (na composta). */
export interface RascunhoDeCriterio {
  readonly criterio: CriterioDados;
  readonly estrategiasDasPartes: Readonly<Record<string, EstrategiaSimples>>;
}

export function rascunhoDe(disciplina: DisciplinaDados): RascunhoDeCriterio {
  return {
    criterio: disciplina.criterio,
    estrategiasDasPartes: Object.fromEntries((disciplina.componentes ?? []).map((c) => [c.id, c.estrategia])),
  };
}

/**
 * Aplica o rascunho à versão atual da disciplina. Ao sair da composta, as
 * avaliações das partes passam para a lista geral (nada se perde); ao entrar,
 * a disciplina começa sem partes.
 */
export function aplicarCriterio(disciplina: DisciplinaDados, rascunho: RascunhoDeCriterio): DisciplinaDados {
  const eraComposta = disciplina.criterio.estrategia.tipo === 'composta';
  const seraComposta = rascunho.criterio.estrategia.tipo === 'composta';
  const { componentes, ...semPartes } = disciplina;

  if (!seraComposta) {
    const avaliacoes = eraComposta
      ? [...disciplina.avaliacoes, ...(componentes ?? []).flatMap((c) => c.avaliacoes)]
      : disciplina.avaliacoes;
    return { ...semPartes, criterio: rascunho.criterio, avaliacoes };
  }
  return {
    ...semPartes,
    criterio: rascunho.criterio,
    componentes: (eraComposta ? (componentes ?? []) : []).map((c) => ({
      ...c,
      estrategia: rascunho.estrategiasDasPartes[c.id] ?? c.estrategia,
    })),
  };
}

/** O rascunho mudou algo em relação à disciplina salva? */
export function rascunhoAlterado(disciplina: DisciplinaDados, rascunho: RascunhoDeCriterio): boolean {
  return !iguais(rascunhoDe(disciplina), rascunho);
}

/** Mesma comparação do esquema: sem acentos e sem diferença de maiúsculas. */
function chaveDaVariavel(nome: string): string {
  return nome.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
}

/** Outra avaliação da disciplina já usa esse nome de variável? */
export function variavelEmUso(disciplina: DisciplinaDados, variavel: string, ignorarId?: string): boolean {
  const chave = chaveDaVariavel(variavel);
  return todasAsAvaliacoes(disciplina).some(
    (a) => a.id !== ignorarId && a.variavel !== undefined && chaveDaVariavel(a.variavel) === chave,
  );
}

/** Nomes que uma fórmula pode usar com estas avaliações (P, E, T, P1, PSUB...). */
export function variaveisDisponiveis(
  avaliacoes: readonly AvaliacaoDados[],
  grupos: Readonly<Record<string, string>> = {},
): string[] {
  return [...montarVariaveis(avaliacoes, grupos).values()].map((v) => v.nome);
}

/** Grupos de uma estratégia de fórmula: os padrão (P, E, T) mais os extras. */
export function gruposDaFormula(estrategia: EstrategiaSimples): Readonly<Record<string, string>> {
  return estrategia.tipo === 'formula' ? { ...GRUPOS_PADRAO, ...(estrategia.grupos ?? {}) } : GRUPOS_PADRAO;
}

/**
 * O que impede salvar o rascunho do critério, em português. Vazio: pode salvar.
 * Fórmulas precisam estar bem escritas e usar só nomes que existem.
 */
export function problemasDoCriterio(disciplina: DisciplinaDados, rascunho: RascunhoDeCriterio): string[] {
  const problemas: string[] = [];
  const conferirFormula = (estrategia: EstrategiaSimples, avaliacoes: readonly AvaliacaoDados[], onde: string) => {
    if (estrategia.tipo !== 'formula') return;
    const disponiveis = variaveisDisponiveis(avaliacoes, estrategia.grupos);
    const { valida, erro } = validarFormula(estrategia.expressao, disponiveis);
    if (!valida) problemas.push(`${onde}: ${erro?.mensagem ?? 'a fórmula tem um problema.'}`);
  };
  const { criterio } = rascunho;
  if (criterio.estrategia.tipo === 'composta') {
    for (const parte of disciplina.componentes ?? []) {
      const estrategia = rascunho.estrategiasDasPartes[parte.id] ?? parte.estrategia;
      conferirFormula(estrategia, parte.avaliacoes, `Fórmula de ${parte.nome}`);
    }
  } else {
    const avaliacoes =
      disciplina.criterio.estrategia.tipo === 'composta' ? todasAsAvaliacoes(disciplina) : disciplina.avaliacoes;
    conferirFormula(criterio.estrategia, avaliacoes, 'Fórmula');
  }
  if (criterio.notaMinima > criterio.escala) problemas.push('A nota mínima passa da escala.');
  return problemas;
}
