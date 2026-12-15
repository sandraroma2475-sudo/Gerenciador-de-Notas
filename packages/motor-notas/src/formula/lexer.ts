import { ErroDeFormula } from './erros.ts';

export type Operador = '+' | '-' | '*' | '/' | '^' | '<' | '<=' | '>' | '>=' | '==' | '=' | '!=' | 'e' | 'ou' | 'nao';

export type Token =
  | { readonly tipo: 'numero'; readonly valor: number; readonly pos: number }
  | { readonly tipo: 'nome'; readonly texto: string; readonly pos: number }
  | { readonly tipo: 'operador'; readonly op: Operador; readonly pos: number }
  | { readonly tipo: 'abre' | 'fecha' | 'pontoEVirgula' | 'virgula' | 'quebra' | 'fim'; readonly pos: number };

/** Limites contra fórmulas gigantes (ver docs/adr/0005). */
export const LIMITES_FORMULA = {
  caracteres: 2000,
  tokens: 1000,
  profundidade: 32,
  instrucoes: 30,
  argumentos: 50,
} as const;

const NUMERO = /\d+(?:[.,]\d+)?|\.\d+/y;
const NOME = /[\p{L}_][\p{L}\p{N}_]*/uy;
const PALAVRAS: Readonly<Record<string, Operador>> = { e: 'e', ou: 'ou', nao: 'nao', não: 'nao' };

/** Operadores de dois caracteres, testados antes dos de um. */
const DUPLOS: Readonly<Record<string, Operador>> = {
  '<=': '<=',
  '>=': '>=',
  '==': '==',
  '!=': '!=',
  '<>': '!=',
  '&&': 'e',
  '||': 'ou',
};

const SIMPLES: Readonly<Record<string, Operador>> = {
  '+': '+',
  '-': '-',
  '−': '-',
  '–': '-',
  '*': '*',
  '×': '*',
  '·': '*',
  '/': '/',
  '÷': '/',
  '^': '^',
  '<': '<',
  '>': '>',
  '=': '=',
  '!': 'nao',
};

/**
 * Quebra a fórmula em tokens.
 *
 * Vírgula entre dígitos é separador decimal (1,5 = 1.5), como no Brasil;
 * nos demais casos separa argumentos. O separador recomendado é `;`.
 */
export function tokenizar(fonte: string): Token[] {
  if (fonte.length > LIMITES_FORMULA.caracteres) {
    throw new ErroDeFormula(
      'muito_longa',
      `A fórmula passa de ${LIMITES_FORMULA.caracteres} caracteres.`,
      LIMITES_FORMULA.caracteres,
    );
  }

  const tokens: Token[] = [];
  let i = 0;

  const empurrar = (token: Token): void => {
    if (tokens.length >= LIMITES_FORMULA.tokens) {
      throw new ErroDeFormula('muito_longa', 'A fórmula tem partes demais.', token.pos);
    }
    tokens.push(token);
  };

  while (i < fonte.length) {
    const c = fonte.charAt(i);

    if (c === '\n') {
      if (tokens.at(-1)?.tipo !== 'quebra') empurrar({ tipo: 'quebra', pos: i });
      i += 1;
      continue;
    }
    if (c === ' ' || c === '\t' || c === '\r' || c === ' ') {
      i += 1;
      continue;
    }

    NUMERO.lastIndex = i;
    const numero = NUMERO.exec(fonte);
    if (numero) {
      empurrar({ tipo: 'numero', valor: Number(numero[0].replace(',', '.')), pos: i });
      i += numero[0].length;
      continue;
    }

    NOME.lastIndex = i;
    const nome = NOME.exec(fonte);
    if (nome) {
      const palavra = PALAVRAS[nome[0]];
      empurrar(
        palavra === undefined ? { tipo: 'nome', texto: nome[0], pos: i } : { tipo: 'operador', op: palavra, pos: i },
      );
      i += nome[0].length;
      continue;
    }

    const duplo = DUPLOS[fonte.slice(i, i + 2)];
    if (duplo !== undefined) {
      empurrar({ tipo: 'operador', op: duplo, pos: i });
      i += 2;
      continue;
    }

    const simples = SIMPLES[c];
    if (simples !== undefined) {
      empurrar({ tipo: 'operador', op: simples, pos: i });
      i += 1;
      continue;
    }

    const pontuacao =
      c === '(' ? 'abre' : c === ')' ? 'fecha' : c === ';' ? 'pontoEVirgula' : c === ',' ? 'virgula' : null;
    if (pontuacao !== null) {
      empurrar({ tipo: pontuacao, pos: i });
      i += 1;
      continue;
    }

    throw new ErroDeFormula('caractere_invalido', `Caractere inválido “${c}” na posição ${i + 1}.`, i);
  }

  tokens.push({ tipo: 'fim', pos: fonte.length });
  return tokens;
}
