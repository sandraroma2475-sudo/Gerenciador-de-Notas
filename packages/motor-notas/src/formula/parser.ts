import { ErroDeFormula } from './erros.ts';
import { LIMITES_FORMULA, type Operador, type Token } from './lexer.ts';

export type OperadorBinario = Exclude<Operador, 'nao' | '='>;

export type No =
  | { readonly tipo: 'numero'; readonly valor: number; readonly pos: number }
  | { readonly tipo: 'variavel'; readonly nome: string; readonly chave: string; readonly pos: number }
  | { readonly tipo: 'unario'; readonly op: '-' | '+' | 'nao'; readonly arg: No; readonly pos: number }
  | {
      readonly tipo: 'binario';
      readonly op: OperadorBinario;
      readonly esq: No;
      readonly dir: No;
      readonly pos: number;
    }
  | {
      readonly tipo: 'chamada';
      readonly nome: string;
      readonly chave: string;
      readonly args: readonly No[];
      readonly pos: number;
    };

export type Instrucao =
  | {
      readonly tipo: 'definicao';
      readonly nome: string;
      readonly chave: string;
      readonly expr: No;
      readonly pos: number;
    }
  | { readonly tipo: 'expressao'; readonly expr: No; readonly pos: number };

export interface Programa {
  readonly instrucoes: readonly Instrucao[];
}

/** Chave de nomes: sem acentos e em maiúsculas ("Média" e "MEDIA" são o mesmo nome). */
export function chaveDeNome(nome: string): string {
  return nome.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
}

const COMPARACOES = new Set<Operador>(['<', '<=', '>', '>=', '==', '=', '!=']);

function descreverToken(token: Token): string {
  switch (token.tipo) {
    case 'numero':
      return `o número ${token.valor}`;
    case 'nome':
      return `“${token.texto}”`;
    case 'operador':
      return `“${token.op}”`;
    case 'abre':
      return '“(”';
    case 'fecha':
      return '“)”';
    case 'pontoEVirgula':
      return '“;”';
    case 'virgula':
      return '“,”';
    case 'quebra':
      return 'uma quebra de linha';
    case 'fim':
      return 'o fim da fórmula';
  }
}

class Parser {
  private i = 0;
  private profundidade = 0;
  private readonly tokens: readonly Token[];

  constructor(tokens: readonly Token[]) {
    this.tokens = tokens;
  }

  private get atual(): Token {
    // O último token é sempre `fim`, então o índice nunca passa do array.
    return this.tokens[Math.min(this.i, this.tokens.length - 1)] as Token;
  }

  /** Lido por método para o TypeScript não "congelar" o estreitamento entre avanços. */
  private tipoAtual(): Token['tipo'] {
    return this.atual.tipo;
  }

  private proximo(): Token {
    return this.tokens[Math.min(this.i + 1, this.tokens.length - 1)] as Token;
  }

  private avancar(): Token {
    const token = this.atual;
    this.i += 1;
    return token;
  }

  private ehOperador(...ops: Operador[]): boolean {
    const t = this.atual;
    return t.tipo === 'operador' && ops.includes(t.op);
  }

  private erroEsperado(oQue: string): never {
    const t = this.atual;
    throw new ErroDeFormula(
      'sintaxe',
      `Esperava ${oQue}, mas encontrei ${descreverToken(t)} (posição ${t.pos + 1}).`,
      t.pos,
    );
  }

  private entrar(pos: number): void {
    this.profundidade += 1;
    if (this.profundidade > LIMITES_FORMULA.profundidade) {
      throw new ErroDeFormula(
        'muito_aninhada',
        `A fórmula tem níveis demais de parênteses ou operadores (máximo ${LIMITES_FORMULA.profundidade}).`,
        pos,
      );
    }
  }

  private sair(): void {
    this.profundidade -= 1;
  }

  private pularSeparadoresDeInstrucao(): boolean {
    let pulou = false;
    while (this.tipoAtual() === 'quebra' || this.tipoAtual() === 'pontoEVirgula') {
      this.avancar();
      pulou = true;
    }
    return pulou;
  }

  programa(): Programa {
    const instrucoes: Instrucao[] = [];
    this.pularSeparadoresDeInstrucao();
    while (this.tipoAtual() !== 'fim') {
      if (instrucoes.length >= LIMITES_FORMULA.instrucoes) {
        throw new ErroDeFormula(
          'muito_longa',
          `A fórmula tem linhas demais (máximo ${LIMITES_FORMULA.instrucoes}).`,
          this.atual.pos,
        );
      }
      instrucoes.push(this.instrucao());
      if (this.tipoAtual() === 'fim') break;
      if (!this.pularSeparadoresDeInstrucao()) this.erroEsperado('o fim da linha');
    }
    if (instrucoes.length === 0) {
      throw new ErroDeFormula('vazia', 'A fórmula está vazia.', 0);
    }
    return { instrucoes };
  }

  private instrucao(): Instrucao {
    const t = this.atual;
    const seguinte = this.proximo();
    if (t.tipo === 'nome' && seguinte.tipo === 'operador' && seguinte.op === '=') {
      this.avancar();
      this.avancar();
      return { tipo: 'definicao', nome: t.texto, chave: chaveDeNome(t.texto), expr: this.expressao(), pos: t.pos };
    }
    return { tipo: 'expressao', expr: this.expressao(), pos: t.pos };
  }

  private expressao(): No {
    this.entrar(this.atual.pos);
    const no = this.ou();
    this.sair();
    return no;
  }

  private ou(): No {
    let esq = this.e();
    while (this.ehOperador('ou')) {
      const pos = this.avancar().pos;
      esq = { tipo: 'binario', op: 'ou', esq, dir: this.e(), pos };
    }
    return esq;
  }

  private e(): No {
    let esq = this.nao();
    while (this.ehOperador('e')) {
      const pos = this.avancar().pos;
      esq = { tipo: 'binario', op: 'e', esq, dir: this.nao(), pos };
    }
    return esq;
  }

  private nao(): No {
    if (this.ehOperador('nao')) {
      const pos = this.avancar().pos;
      this.entrar(pos);
      const arg = this.nao();
      this.sair();
      return { tipo: 'unario', op: 'nao', arg, pos };
    }
    return this.comparacao();
  }

  private comparacao(): No {
    const esq = this.aditiva();
    const t = this.atual;
    if (t.tipo === 'operador' && COMPARACOES.has(t.op)) {
      this.avancar();
      const op: OperadorBinario = t.op === '=' ? '==' : (t.op as OperadorBinario);
      const no: No = { tipo: 'binario', op, esq, dir: this.aditiva(), pos: t.pos };
      const depois = this.atual;
      if (depois.tipo === 'operador' && COMPARACOES.has(depois.op)) {
        throw new ErroDeFormula(
          'sintaxe',
          `Use “e” para juntar comparações (ex.: P >= 3 e P < 5), na posição ${depois.pos + 1}.`,
          depois.pos,
        );
      }
      return no;
    }
    return esq;
  }

  private aditiva(): No {
    let esq = this.multiplicativa();
    while (this.ehOperador('+', '-')) {
      const t = this.avancar();
      const op = t.tipo === 'operador' && t.op === '-' ? '-' : '+';
      esq = { tipo: 'binario', op, esq, dir: this.multiplicativa(), pos: t.pos };
    }
    return esq;
  }

  private multiplicativa(): No {
    let esq = this.unaria();
    while (this.ehOperador('*', '/')) {
      const t = this.avancar();
      const op = t.tipo === 'operador' && t.op === '/' ? '/' : '*';
      esq = { tipo: 'binario', op, esq, dir: this.unaria(), pos: t.pos };
    }
    return esq;
  }

  private unaria(): No {
    if (this.ehOperador('-', '+')) {
      const t = this.avancar();
      this.entrar(t.pos);
      const arg = this.unaria();
      this.sair();
      return { tipo: 'unario', op: t.tipo === 'operador' && t.op === '-' ? '-' : '+', arg, pos: t.pos };
    }
    return this.potencia();
  }

  private potencia(): No {
    const base = this.primaria();
    if (this.ehOperador('^')) {
      const pos = this.avancar().pos;
      this.entrar(pos);
      const expoente = this.unaria();
      this.sair();
      return { tipo: 'binario', op: '^', esq: base, dir: expoente, pos };
    }
    return base;
  }

  private primaria(): No {
    const t = this.atual;
    switch (t.tipo) {
      case 'numero':
        this.avancar();
        return { tipo: 'numero', valor: t.valor, pos: t.pos };
      case 'nome': {
        this.avancar();
        if (this.atual.tipo === 'abre') return this.chamada(t.texto, t.pos);
        return { tipo: 'variavel', nome: t.texto, chave: chaveDeNome(t.texto), pos: t.pos };
      }
      case 'abre': {
        this.avancar();
        const dentro = this.expressao();
        if (this.atual.tipo !== 'fecha') this.erroEsperado('“)”');
        this.avancar();
        return dentro;
      }
      default:
        return this.erroEsperado('um número, uma variável ou “(”');
    }
  }

  private chamada(nome: string, pos: number): No {
    this.avancar(); // "("
    const args: No[] = [];
    if (this.atual.tipo !== 'fecha') {
      for (;;) {
        if (args.length >= LIMITES_FORMULA.argumentos) {
          throw new ErroDeFormula(
            'argumentos',
            `Argumentos demais em ${nome} (máximo ${LIMITES_FORMULA.argumentos}).`,
            pos,
          );
        }
        args.push(this.expressao());
        if (this.atual.tipo === 'pontoEVirgula' || this.atual.tipo === 'virgula') {
          this.avancar();
          continue;
        }
        break;
      }
    }
    if (this.atual.tipo !== 'fecha') this.erroEsperado('“;” ou “)”');
    this.avancar();
    return { tipo: 'chamada', nome, chave: chaveDeNome(nome), args, pos };
  }
}

export function analisar(tokens: readonly Token[]): Programa {
  return new Parser(tokens).programa();
}
