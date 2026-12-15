import { arredondar, TOLERANCIA } from '../numeros.ts';
import { ErroDeFormula } from './erros.ts';
import type { No, Programa } from './parser.ts';

type TipoValor = 'numero' | 'logico';
type Valor = number | boolean;

interface DescricaoFuncao {
  /** Nome como aparece na documentação. */
  readonly nome: string;
  readonly minimo: number;
  readonly maximo: number;
  readonly retorno: TipoValor;
  readonly uso: string;
}

const FUNCOES = new Map<string, DescricaoFuncao>([
  ['MIN', { nome: 'min', minimo: 1, maximo: Infinity, retorno: 'numero', uso: 'min(P1; P2)' }],
  ['MENOR', { nome: 'menor', minimo: 1, maximo: Infinity, retorno: 'numero', uso: 'menor(P1; P2)' }],
  ['MAX', { nome: 'max', minimo: 1, maximo: Infinity, retorno: 'numero', uso: 'max(P1; P2)' }],
  ['MAIOR', { nome: 'maior', minimo: 1, maximo: Infinity, retorno: 'numero', uso: 'maior(P1; P2)' }],
  ['MEDIA', { nome: 'media', minimo: 1, maximo: Infinity, retorno: 'numero', uso: 'media(P1; P2; P3)' }],
  ['SOMA', { nome: 'soma', minimo: 1, maximo: Infinity, retorno: 'numero', uso: 'soma(E1; E2)' }],
  ['ABS', { nome: 'abs', minimo: 1, maximo: 1, retorno: 'numero', uso: 'abs(P1 - P2)' }],
  ['RAIZ', { nome: 'raiz', minimo: 1, maximo: 1, retorno: 'numero', uso: 'raiz(P * E)' }],
  ['ARREDONDAR', { nome: 'arredondar', minimo: 1, maximo: 2, retorno: 'numero', uso: 'arredondar(MF; 1)' }],
  ['SE', { nome: 'se', minimo: 3, maximo: 3, retorno: 'numero', uso: 'se(P >= 5; P; 0)' }],
  ['TEMNOTA', { nome: 'temNota', minimo: 1, maximo: 1, retorno: 'logico', uso: 'temNota(PSUB)' }],
]);

/** Funções aceitas nas fórmulas, para exibir na ajuda. */
export const FUNCOES_DISPONIVEIS: readonly { readonly nome: string; readonly uso: string }[] = [
  ...FUNCOES.values(),
].map(({ nome, uso }) => ({ nome, uso }));

const NOMES_PARA_AJUDA = 'min, max, media, soma, se, abs, raiz, arredondar e temNota';

function nomeDoTipo(tipo: TipoValor): string {
  return tipo === 'numero' ? 'um número' : 'uma condição (comparação)';
}

function exigirTipo(obtido: TipoValor, esperado: TipoValor, pos: number, contexto: string): void {
  if (obtido !== esperado) {
    throw new ErroDeFormula(
      'tipo',
      `${contexto} precisa ser ${nomeDoTipo(esperado)}, mas é ${nomeDoTipo(obtido)} (posição ${pos + 1}).`,
      pos,
    );
  }
}

/**
 * Checagens que não dependem das notas: funções existentes, número de
 * argumentos, tipos (número × condição) e nomes definidos duas vezes.
 */
export function verificarPrograma(programa: Programa): void {
  const definidos = new Map<string, TipoValor>();

  const tipoDe = (no: No): TipoValor => {
    switch (no.tipo) {
      case 'numero':
        return 'numero';
      case 'variavel':
        return definidos.get(no.chave) ?? 'numero';
      case 'unario': {
        const tipoArg = tipoDe(no.arg);
        if (no.op === 'nao') {
          exigirTipo(tipoArg, 'logico', no.arg.pos, 'O que vem depois de “não”');
          return 'logico';
        }
        exigirTipo(tipoArg, 'numero', no.arg.pos, `O que vem depois de “${no.op}”`);
        return 'numero';
      }
      case 'binario': {
        const esq = tipoDe(no.esq);
        const dir = tipoDe(no.dir);
        if (no.op === 'e' || no.op === 'ou') {
          exigirTipo(esq, 'logico', no.esq.pos, `O lado esquerdo de “${no.op}”`);
          exigirTipo(dir, 'logico', no.dir.pos, `O lado direito de “${no.op}”`);
          return 'logico';
        }
        exigirTipo(esq, 'numero', no.esq.pos, `O lado esquerdo de “${no.op}”`);
        exigirTipo(dir, 'numero', no.dir.pos, `O lado direito de “${no.op}”`);
        return ['<', '<=', '>', '>=', '==', '!='].includes(no.op) ? 'logico' : 'numero';
      }
      case 'chamada': {
        const funcao = FUNCOES.get(no.chave);
        if (funcao === undefined) {
          throw new ErroDeFormula(
            'funcao_desconhecida',
            `Não conheço a função “${no.nome}”. Use ${NOMES_PARA_AJUDA}.`,
            no.pos,
          );
        }
        if (no.args.length < funcao.minimo || no.args.length > funcao.maximo) {
          const esperado =
            funcao.minimo === funcao.maximo
              ? `${funcao.minimo} argumento${funcao.minimo > 1 ? 's' : ''}`
              : funcao.maximo === Infinity
                ? `pelo menos ${funcao.minimo} argumento`
                : `de ${funcao.minimo} a ${funcao.maximo} argumentos`;
          throw new ErroDeFormula(
            'argumentos',
            `A função ${funcao.nome} precisa de ${esperado}. Exemplo: ${funcao.uso}.`,
            no.pos,
          );
        }
        if (no.chave === 'SE') {
          const [condicao, seVerdadeiro, seFalso] = no.args as [No, No, No];
          exigirTipo(tipoDe(condicao), 'logico', condicao.pos, 'A condição do “se”');
          exigirTipo(tipoDe(seVerdadeiro), 'numero', seVerdadeiro.pos, 'O valor “se verdadeiro”');
          exigirTipo(tipoDe(seFalso), 'numero', seFalso.pos, 'O valor “se falso”');
          return 'numero';
        }
        if (no.chave === 'TEMNOTA') {
          const [arg] = no.args as [No];
          if (arg.tipo !== 'variavel') {
            throw new ErroDeFormula(
              'argumentos',
              'temNota recebe o nome de uma avaliação, ex.: temNota(PSUB).',
              arg.pos,
            );
          }
          return 'logico';
        }
        for (const arg of no.args) exigirTipo(tipoDe(arg), 'numero', arg.pos, `Cada argumento de ${funcao.nome}`);
        return funcao.retorno;
      }
    }
  };

  programa.instrucoes.forEach((instrucao, indice) => {
    const tipo = tipoDe(instrucao.expr);
    if (instrucao.tipo === 'definicao') {
      if (definidos.has(instrucao.chave)) {
        throw new ErroDeFormula('redefinicao', `“${instrucao.nome}” foi definido duas vezes.`, instrucao.pos);
      }
      definidos.set(instrucao.chave, tipo);
    }
    if (indice === programa.instrucoes.length - 1) {
      exigirTipo(tipo, 'numero', instrucao.expr.pos, 'O resultado da fórmula');
    }
  });
}

/** Valor de uma variável vinda das avaliações. `null` = avaliação sem nota. */
export interface EntradaVariavel {
  readonly nome: string;
  readonly valor: number | null;
}

export interface Execucao {
  readonly valor: number;
  /** Chaves das variáveis de avaliação usadas, na ordem do primeiro uso. */
  readonly usadas: readonly string[];
  readonly definicoes: readonly { readonly nome: string; readonly valor: number }[];
}

function finito(valor: number, pos: number): number {
  if (!Number.isFinite(valor)) {
    throw new ErroDeFormula('resultado_invalido', `A conta não dá um número válido (posição ${pos + 1}).`, pos);
  }
  return valor;
}

/** Executa o programa já verificado com os valores das avaliações. */
export function executar(programa: Programa, variaveis: ReadonlyMap<string, EntradaVariavel>): Execucao {
  const definidos = new Map<string, Valor>();
  const usadas: string[] = [];
  const definicoes: { nome: string; valor: number }[] = [];

  const lerVariavel = (no: Extract<No, { tipo: 'variavel' }>): Valor => {
    const definido = definidos.get(no.chave);
    if (definido !== undefined) return definido;
    const entrada = variaveis.get(no.chave);
    if (entrada === undefined) {
      throw new ErroDeFormula(
        'variavel_desconhecida',
        `Não existe avaliação nem definição chamada “${no.nome}” (posição ${no.pos + 1}).`,
        no.pos,
      );
    }
    if (!usadas.includes(no.chave)) usadas.push(no.chave);
    if (entrada.valor === null) {
      throw new ErroDeFormula('variavel_sem_nota', `${entrada.nome} ainda não tem nota.`, no.pos);
    }
    return entrada.valor;
  };

  const num = (no: No): number => avaliar(no) as number;
  const logico = (no: No): boolean => avaliar(no) as boolean;

  const avaliar = (no: No): Valor => {
    switch (no.tipo) {
      case 'numero':
        return no.valor;
      case 'variavel':
        return lerVariavel(no);
      case 'unario':
        if (no.op === 'nao') return !logico(no.arg);
        return no.op === '-' ? -num(no.arg) : num(no.arg);
      case 'binario': {
        switch (no.op) {
          case 'e':
            return logico(no.esq) && logico(no.dir);
          case 'ou':
            return logico(no.esq) || logico(no.dir);
          case '+':
            return finito(num(no.esq) + num(no.dir), no.pos);
          case '-':
            return finito(num(no.esq) - num(no.dir), no.pos);
          case '*':
            return finito(num(no.esq) * num(no.dir), no.pos);
          case '/': {
            const dividendo = num(no.esq);
            const divisor = num(no.dir);
            if (divisor === 0) {
              throw new ErroDeFormula('divisao_por_zero', `Divisão por zero (posição ${no.pos + 1}).`, no.pos);
            }
            return finito(dividendo / divisor, no.pos);
          }
          case '^':
            return finito(num(no.esq) ** num(no.dir), no.pos);
          case '<':
            return num(no.esq) < num(no.dir) - TOLERANCIA;
          case '<=':
            return num(no.esq) <= num(no.dir) + TOLERANCIA;
          case '>':
            return num(no.esq) > num(no.dir) + TOLERANCIA;
          case '>=':
            return num(no.esq) >= num(no.dir) - TOLERANCIA;
          case '==':
            return Math.abs(num(no.esq) - num(no.dir)) <= TOLERANCIA;
          case '!=':
            return Math.abs(num(no.esq) - num(no.dir)) > TOLERANCIA;
        }
        // Sem `default`: o TypeScript garante que todos os operadores foram tratados.
        throw new Error('operador desconhecido');
      }
      case 'chamada':
        return chamar(no);
    }
  };

  const chamar = (no: Extract<No, { tipo: 'chamada' }>): Valor => {
    if (no.chave === 'SE') {
      const [condicao, seVerdadeiro, seFalso] = no.args as [No, No, No];
      return logico(condicao) ? num(seVerdadeiro) : num(seFalso);
    }
    if (no.chave === 'TEMNOTA') {
      const arg = no.args[0] as Extract<No, { tipo: 'variavel' }>;
      if (definidos.has(arg.chave)) return true;
      const entrada = variaveis.get(arg.chave);
      if (entrada === undefined) {
        throw new ErroDeFormula(
          'variavel_desconhecida',
          `Não existe avaliação chamada “${arg.nome}” (posição ${arg.pos + 1}).`,
          arg.pos,
        );
      }
      if (!usadas.includes(arg.chave)) usadas.push(arg.chave);
      return entrada.valor !== null;
    }
    const valores = no.args.map(num);
    switch (no.chave) {
      case 'MIN':
      case 'MENOR':
        return Math.min(...valores);
      case 'MAX':
      case 'MAIOR':
        return Math.max(...valores);
      case 'SOMA':
        return finito(
          valores.reduce((a, b) => a + b, 0),
          no.pos,
        );
      case 'MEDIA':
        return finito(valores.reduce((a, b) => a + b, 0) / valores.length, no.pos);
      case 'ABS':
        return Math.abs(valores[0] as number);
      case 'RAIZ': {
        const x = valores[0] as number;
        if (x < 0) {
          throw new ErroDeFormula('resultado_invalido', `Raiz de número negativo (posição ${no.pos + 1}).`, no.pos);
        }
        return Math.sqrt(x);
      }
      case 'ARREDONDAR': {
        const casas = valores[1] ?? 0;
        if (!Number.isInteger(casas) || casas < 0 || casas > 6) {
          throw new ErroDeFormula('argumentos', 'arredondar aceita de 0 a 6 casas decimais.', no.pos);
        }
        return arredondar(valores[0] as number, casas);
      }
      default:
        // Funções desconhecidas são barradas em verificarPrograma.
        throw new ErroDeFormula('funcao_desconhecida', `Não conheço a função “${no.nome}”.`, no.pos);
    }
  };

  let ultimo: Valor = 0;
  for (const instrucao of programa.instrucoes) {
    const valor = avaliar(instrucao.expr);
    if (instrucao.tipo === 'definicao') {
      if (variaveis.has(instrucao.chave)) {
        throw new ErroDeFormula(
          'redefinicao',
          `“${instrucao.nome}” já é uma avaliação e não pode ser redefinida.`,
          instrucao.pos,
        );
      }
      definidos.set(instrucao.chave, valor);
      if (typeof valor === 'number') definicoes.push({ nome: instrucao.nome, valor });
    }
    ultimo = valor;
  }

  if (typeof ultimo !== 'number' || !Number.isFinite(ultimo)) {
    throw new ErroDeFormula('resultado_invalido', 'O resultado da fórmula não é um número válido.');
  }
  return { valor: ultimo, usadas, definicoes };
}
