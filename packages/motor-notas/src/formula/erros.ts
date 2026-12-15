import type { CodigoErroFormula, ErroFormula } from '../tipos.ts';

/** Erro interno do compilador e do avaliador; vira `ErroFormula` na fronteira pública. */
export class ErroDeFormula extends Error {
  readonly codigo: CodigoErroFormula;
  readonly posicao: number | undefined;

  constructor(codigo: CodigoErroFormula, mensagem: string, posicao?: number) {
    super(mensagem);
    this.name = 'ErroDeFormula';
    this.codigo = codigo;
    this.posicao = posicao;
  }

  paraObjeto(): ErroFormula {
    return this.posicao === undefined
      ? { codigo: this.codigo, mensagem: this.message }
      : { codigo: this.codigo, mensagem: this.message, posicao: this.posicao };
  }
}
