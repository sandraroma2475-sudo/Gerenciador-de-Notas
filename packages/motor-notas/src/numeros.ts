import type { Avaliacao } from './tipos.ts';

/** Tolerância usada em comparações entre números calculados (ex.: P >= 5). */
export const TOLERANCIA = 1e-9;

/** Desloca a vírgula decimal pela representação em texto, sem multiplicar. */
function deslocarVirgula(valor: number, casas: number): number {
  const [mantissa, expoente] = String(valor).split('e');
  return Number(`${mantissa}e${Number(expoente ?? 0) + casas}`);
}

/** Remove o ruído de ponto flutuante: 4,994999999999999 vira 4,995. */
function limparRuido(valor: number): number {
  return Number(valor.toPrecision(12));
}

function casasValidas(casas: number): number {
  return Math.max(0, Math.min(10, Math.trunc(casas)));
}

/**
 * Arredonda "meio para cima" em base 10, como se faz no papel.
 *
 * Diferente de `Math.round(v * 100) / 100` (usado na v1), não erra nos casos
 * de fronteira: 4,995 vira 5,00 (a v1 dava 4,99) e 1,005 vira 1,01.
 */
export function arredondar(valor: number, casas: number): number {
  if (!Number.isFinite(valor)) return valor;
  const c = casasValidas(casas);
  const deslocado = deslocarVirgula(limparRuido(valor), c);
  const arredondado = Math.sign(deslocado) * Math.round(Math.abs(deslocado));
  return deslocarVirgula(arredondado, -c) + 0;
}

/** Arredonda para cima em base 10 (6,001 vira 6,01; 6,0000000001 fica 6). */
export function arredondarParaCima(valor: number, casas: number): number {
  if (!Number.isFinite(valor)) return valor;
  const c = casasValidas(casas);
  const deslocado = deslocarVirgula(limparRuido(valor), c);
  return deslocarVirgula(Math.ceil(deslocado), -c) + 0;
}

/** Texto em minúsculas, sem acentos e sem espaços nas pontas: "Laboratório " → "laboratorio". */
export function normalizarTexto(texto: string): string {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();
}

/** Chave usada para agrupar e comparar tipos de avaliação. Tipo vazio vira "outros". */
export function chaveDoTipo(tipo: string): string {
  return normalizarTexto(tipo) || 'outros';
}

export function temNota(avaliacao: Avaliacao): avaliacao is Avaliacao & { readonly nota: number } {
  return typeof avaliacao.nota === 'number' && Number.isFinite(avaliacao.nota);
}

export function estaAtiva(avaliacao: Avaliacao): boolean {
  return avaliacao.ativa !== false;
}

/** Nota máxima que vale para a avaliação: a dela, ou a escala quando ausente ou ≤ 0. */
export function notaMaximaEfetiva(avaliacao: Avaliacao, escala: number): number {
  const maxima = avaliacao.notaMaxima;
  return typeof maxima === 'number' && Number.isFinite(maxima) && maxima > 0 ? maxima : escala;
}

/** Peso utilizável: números não finitos viram 0. */
export function pesoValido(peso: number): number {
  return Number.isFinite(peso) ? peso : 0;
}
