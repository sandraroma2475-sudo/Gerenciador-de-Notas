/**
 * Funções puras que transformam o que a pessoa digita e o que o motor devolve
 * em dados e textos para a tela. Ficam fora dos componentes para ter teste.
 */
import { formatarNumero, type ResultadoNotaNecessaria, type Situacao } from '@gerenciador/motor-notas';

export type NotaDigitada =
  | { readonly tipo: 'vazia' }
  | { readonly tipo: 'valida'; readonly nota: number }
  | { readonly tipo: 'invalida'; readonly mensagem: string };

const FORMATO_NOTA = /^\d{1,3}(?:[.,]\d{1,3})?$/;

/**
 * Lê uma nota digitada no formato brasileiro ("6,5") ou com ponto ("6.5").
 * Aceita de 0 até a nota máxima, com até 3 casas decimais. Recusa notação
 * científica, sinais, espaços no meio e separador de milhar.
 */
export function lerNotaDigitada(texto: string, notaMaxima: number): NotaDigitada {
  const limpo = texto.trim();
  if (limpo === '') return { tipo: 'vazia' };
  const numero = FORMATO_NOTA.test(limpo) ? Number(limpo.replace(',', '.')) : Number.NaN;
  if (!Number.isFinite(numero) || numero < 0 || numero > notaMaxima) {
    return { tipo: 'invalida', mensagem: `Use uma nota de 0 a ${String(notaMaxima).replace('.', ',')}.` };
  }
  return { tipo: 'valida', nota: numero };
}

/**
 * Texto da situação, sem alarde (ADR 0010): enquanto falta alguma nota, a
 * situação vale "até aqui" e a palavra "reprovado" não aparece.
 */
export function textoDaSituacao(situacao: Situacao, faltaNota: boolean): string {
  switch (situacao) {
    case 'indefinido':
      return 'Sem média ainda';
    case 'aprovado':
      return faltaNota ? 'Acima da mínima até aqui' : 'Aprovado';
    case 'atencao':
      return faltaNota ? 'Perto da mínima até aqui' : 'Atenção: perto da mínima';
    case 'reprovado':
      return faltaNota ? 'Abaixo da mínima até aqui' : 'Reprovado';
  }
}

const formatadores = new Map<number, Intl.NumberFormat>();

/** Média com casas fixas, no formato brasileiro: 5.7 com 2 casas → "5,70". */
export function formatarMedia(valor: number, casas: number): string {
  let formatador = formatadores.get(casas);
  if (formatador === undefined) {
    formatador = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
    formatadores.set(casas, formatador);
  }
  return formatador.format(valor + 0);
}

/**
 * Frase da nota necessária para uma avaliação. É informação, não meta
 * (ADR 0010): sem exclamação, sem cor de alerta.
 */
export function textoNotaNecessaria(resultado: ResultadoNotaNecessaria, alvoId: string, nomeAlvo: string): string {
  const meta = formatarNumero(resultado.meta);
  const nota = resultado.notas[alvoId];
  switch (resultado.status) {
    case 'possivel':
      return `Para fechar com ${meta}, a ${nomeAlvo} precisa de ${formatarMedia(nota ?? 0, 2)}.`;
    case 'ja_atingida':
      return `Mesmo com 0 na ${nomeAlvo}, a média chega a ${meta}.`;
    case 'impossivel':
      return `Mesmo com ${formatarNumero(nota ?? 0)} na ${nomeAlvo}, a média fica abaixo de ${meta}.`;
    case 'indefinida':
      return 'Lance alguma nota para ver quanto falta.';
  }
}
