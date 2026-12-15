import type { ErroFormula } from '../tipos.ts';
import { type EntradaVariavel, type Execucao, executar, verificarPrograma } from './avaliador.ts';
import { ErroDeFormula } from './erros.ts';
import { tokenizar } from './lexer.ts';
import { analisar, chaveDeNome, type No, type Programa } from './parser.ts';

export { FUNCOES_DISPONIVEIS } from './avaliador.ts';
export { LIMITES_FORMULA } from './lexer.ts';
export type { EntradaVariavel, Execucao, Programa };
export { chaveDeNome };

export type FormulaCompilada =
  | { readonly ok: true; readonly programa: Programa; readonly nomesUsados: readonly string[] }
  | { readonly ok: false; readonly erro: ErroFormula };

const CACHE_MAXIMO = 128;
const cache = new Map<string, FormulaCompilada>();

function coletarNomes(programa: Programa): string[] {
  const definidos = new Set<string>();
  const nomes: string[] = [];
  const visitar = (no: No): void => {
    switch (no.tipo) {
      case 'variavel':
        if (!definidos.has(no.chave) && !nomes.includes(no.chave)) nomes.push(no.chave);
        return;
      case 'unario':
        visitar(no.arg);
        return;
      case 'binario':
        visitar(no.esq);
        visitar(no.dir);
        return;
      case 'chamada':
        for (const arg of no.args) visitar(arg);
        return;
      case 'numero':
        return;
    }
  };
  for (const instrucao of programa.instrucoes) {
    visitar(instrucao.expr);
    if (instrucao.tipo === 'definicao') definidos.add(instrucao.chave);
  }
  return nomes;
}

function compilarSemCache(fonte: string): FormulaCompilada {
  try {
    const programa = analisar(tokenizar(fonte));
    verificarPrograma(programa);
    return { ok: true, programa, nomesUsados: coletarNomes(programa) };
  } catch (erro) {
    if (erro instanceof ErroDeFormula) return { ok: false, erro: erro.paraObjeto() };
    throw erro;
  }
}

/**
 * Compila a fórmula uma vez (com cache) e diz se ela está bem escrita.
 * Nunca lança exceção por causa do texto: erros voltam em `erro`.
 * As posições se referem ao texto normalizado em NFC.
 */
export function compilarFormula(expressao: string): FormulaCompilada {
  const fonte = expressao.normalize('NFC');
  const guardada = cache.get(fonte);
  if (guardada !== undefined) {
    cache.delete(fonte);
    cache.set(fonte, guardada);
    return guardada;
  }
  const compilada = compilarSemCache(fonte);
  cache.set(fonte, compilada);
  if (cache.size > CACHE_MAXIMO) {
    const maisAntiga = cache.keys().next().value;
    if (maisAntiga !== undefined) cache.delete(maisAntiga);
  }
  return compilada;
}

export type ResultadoExecucao = ({ readonly ok: true } & Execucao) | { readonly ok: false; readonly erro: ErroFormula };

/** Executa uma fórmula compilada com os valores das variáveis (chaves de `chaveDeNome`). */
export function executarFormula(
  programa: Programa,
  variaveis: ReadonlyMap<string, EntradaVariavel>,
): ResultadoExecucao {
  try {
    return { ok: true, ...executar(programa, variaveis) };
  } catch (erro) {
    if (erro instanceof ErroDeFormula) return { ok: false, erro: erro.paraObjeto() };
    throw erro;
  }
}

/**
 * Valida a fórmula para a tela de critério: sintaxe, tipos e, se a lista de
 * variáveis disponíveis for informada, nomes que não existem.
 */
export function validarFormula(
  expressao: string,
  variaveisDisponiveis?: Iterable<string>,
): { readonly valida: boolean; readonly erro?: ErroFormula; readonly variaveis: readonly string[] } {
  const compilada = compilarFormula(expressao);
  if (!compilada.ok) return { valida: false, erro: compilada.erro, variaveis: [] };
  if (variaveisDisponiveis !== undefined) {
    const disponiveis = new Set([...variaveisDisponiveis].map(chaveDeNome));
    const desconhecida = compilada.nomesUsados.find((nome) => !disponiveis.has(nome));
    if (desconhecida !== undefined) {
      return {
        valida: false,
        erro: {
          codigo: 'variavel_desconhecida',
          mensagem: `Não existe avaliação chamada “${desconhecida}” nesta disciplina.`,
        },
        variaveis: compilada.nomesUsados,
      };
    }
  }
  return { valida: true, variaveis: compilada.nomesUsados };
}
