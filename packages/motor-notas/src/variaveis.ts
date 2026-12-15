import { chaveDeNome, type EntradaVariavel } from './formula/index.ts';
import { chaveDoTipo, estaAtiva, pesoValido, temNota } from './numeros.ts';
import type { Avaliacao } from './tipos.ts';

/** Grupos padrão, iguais aos da v1: P = provas, E = atividades, T = trabalhos. */
export const GRUPOS_PADRAO: Readonly<Record<string, string>> = {
  P: 'Prova',
  E: 'Atividade',
  T: 'Trabalho',
};

export interface VariavelDaDisciplina extends EntradaVariavel {
  /** Ids das avaliações que formam o valor. */
  readonly avaliacoes: readonly string[];
  /** `true` para variáveis de grupo (P, E, T...), que são médias. */
  readonly grupo: boolean;
}

/** Média ponderada das notas como digitadas (sem normalizar), igual à v1. Sem notas: 0. */
function mediaDoGrupo(itens: readonly (Avaliacao & { readonly nota: number })[]): number {
  if (itens.length === 0) return 0;
  const somaPesos = itens.reduce((soma, item) => soma + pesoValido(item.peso), 0);
  if (somaPesos === 0) {
    return itens.reduce((soma, item) => soma + item.nota, 0) / itens.length;
  }
  const somaPonderada = itens.reduce((soma, item) => soma + item.nota * pesoValido(item.peso), 0);
  return somaPonderada / somaPesos;
}

function valorIndividual(avaliacao: Avaliacao): number | null {
  return estaAtiva(avaliacao) && temNota(avaliacao) ? avaliacao.nota : null;
}

/**
 * Monta as variáveis que uma fórmula pode usar:
 *
 * 1. a `variavel` escolhida em cada avaliação (ex.: PSUB);
 * 2. as médias de grupo P, E, T (e outros grupos configurados);
 * 3. nomes automáticos P1, P2... pela posição dentro do tipo, contando todas
 *    as avaliações do tipo, com ou sem nota, para os nomes não mudarem
 *    quando uma nota é lançada ou uma avaliação é desligada.
 *
 * Avaliações desligadas ou sem nota existem, mas valem `null`.
 */
export function montarVariaveis(
  avaliacoes: readonly Avaliacao[],
  gruposExtras: Readonly<Record<string, string>> = {},
): Map<string, VariavelDaDisciplina> {
  const variaveis = new Map<string, VariavelDaDisciplina>();
  const grupos = { ...GRUPOS_PADRAO, ...gruposExtras };

  for (const avaliacao of avaliacoes) {
    const nome = avaliacao.variavel?.trim();
    if (!nome) continue;
    const chave = chaveDeNome(nome);
    if (variaveis.has(chave)) continue;
    variaveis.set(chave, { nome, valor: valorIndividual(avaliacao), avaliacoes: [avaliacao.id], grupo: false });
  }

  for (const [nomeGrupo, tipo] of Object.entries(grupos)) {
    const chaveGrupo = chaveDeNome(nomeGrupo);
    const chaveTipo = chaveDoTipo(tipo);
    const doTipo = avaliacoes.filter((a) => chaveDoTipo(a.tipo) === chaveTipo);

    if (!variaveis.has(chaveGrupo)) {
      const comNota = doTipo.filter((a): a is Avaliacao & { readonly nota: number } => estaAtiva(a) && temNota(a));
      variaveis.set(chaveGrupo, {
        nome: nomeGrupo,
        valor: mediaDoGrupo(comNota),
        avaliacoes: comNota.map((a) => a.id),
        grupo: true,
      });
    }

    doTipo.forEach((avaliacao, indice) => {
      if (avaliacao.variavel?.trim()) return;
      const nome = `${nomeGrupo}${indice + 1}`;
      const chave = chaveDeNome(nome);
      if (variaveis.has(chave)) return;
      variaveis.set(chave, { nome, valor: valorIndividual(avaliacao), avaliacoes: [avaliacao.id], grupo: false });
    });
  }

  return variaveis;
}
