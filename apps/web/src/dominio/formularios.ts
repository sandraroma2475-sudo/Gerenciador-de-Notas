import type { PeriodoDados } from '@gerenciador/esquemas';
import type { TipoDePeriodo } from './semestres.ts';

/*
 * Leitura dos formulários: transformam o texto digitado em valores do
 * domínio, com mensagens em português. Funções puras, testadas à parte.
 */

export type Leitura<T> =
  | { readonly ok: true; readonly valor: T }
  | { readonly ok: false; readonly erros: Readonly<Record<string, string>> };

const NUMERO = /^\d{1,4}(?:[.,]\d{1,3})?$/;

/** Número em formato brasileiro ("2,5") ou com ponto; `null` se não for número válido. */
export function lerNumero(texto: string): number | null {
  const limpo = texto.trim();
  if (!NUMERO.test(limpo)) return null;
  const numero = Number(limpo.replace(',', '.'));
  return Number.isFinite(numero) ? numero : null;
}

/** Código de disciplina normalizado ("mac 2166" → "MAC2166"); vazio vira `undefined`. */
export function normalizarCodigo(texto: string): string | undefined {
  const codigo = texto.replace(/\s+/g, '').toUpperCase();
  return codigo === '' ? undefined : codigo;
}

export interface CamposDaDisciplina {
  readonly nome: string;
  readonly codigo: string;
  readonly creditosAula: string;
  readonly creditosTrabalho: string;
  readonly periodoId: string;
}

export interface ValoresDaDisciplina {
  readonly nome: string;
  readonly codigo: string | undefined;
  readonly creditos: { readonly aula: number; readonly trabalho: number };
  readonly periodoId: string;
}

function lerCreditos(texto: string, erros: Record<string, string>, campo: string): number {
  if (texto.trim() === '') return 0;
  const valor = lerNumero(texto);
  if (valor === null || !Number.isInteger(valor) || valor > 60) {
    erros[campo] = 'Use um número inteiro de 0 a 60.';
    return 0;
  }
  return valor;
}

export function lerFormularioDeDisciplina(campos: CamposDaDisciplina): Leitura<ValoresDaDisciplina> {
  const erros: Record<string, string> = {};
  const nome = campos.nome.trim();
  if (nome === '') erros.nome = 'Dê um nome para a disciplina.';
  else if (nome.length > 160) erros.nome = 'Use no máximo 160 caracteres.';

  const codigo = normalizarCodigo(campos.codigo);
  if (codigo !== undefined && !/^[A-Z0-9]{3,10}$/.test(codigo)) {
    erros.codigo = 'Use só letras e números, como MAC2166.';
  }

  const aula = lerCreditos(campos.creditosAula, erros, 'creditosAula');
  const trabalho = lerCreditos(campos.creditosTrabalho, erros, 'creditosTrabalho');
  if (campos.periodoId === '') erros.periodoId = 'Escolha o semestre.';

  if (Object.keys(erros).length > 0) return { ok: false, erros };
  return { ok: true, valor: { nome, codigo, creditos: { aula, trabalho }, periodoId: campos.periodoId } };
}

export interface CamposDoPeriodo {
  readonly ano: string;
  readonly tipo: TipoDePeriodo;
  readonly planejado: boolean;
}

export function lerFormularioDePeriodo(campos: CamposDoPeriodo): Leitura<Omit<PeriodoDados, 'id'>> {
  const ano = lerNumero(campos.ano);
  if (ano === null || !Number.isInteger(ano) || ano < 1934 || ano > 2100) {
    return { ok: false, erros: { ano: 'Use um ano de 1934 a 2100.' } };
  }
  return {
    ok: true,
    valor: { ano, tipo: campos.tipo, ...(campos.planejado ? { planejado: true } : {}) },
  };
}

export interface CamposDaAvaliacao {
  readonly nome: string;
  readonly tipo: string;
  readonly peso: string;
  readonly notaMaxima: string;
  readonly nota: string;
  readonly variavel: string;
}

export interface ValoresDaAvaliacao {
  readonly nome: string;
  readonly tipo: string;
  readonly peso: number;
  /** `undefined` quando é igual à escala do critério. */
  readonly notaMaxima: number | undefined;
  readonly nota: number | null;
  readonly variavel: string | undefined;
}

const VARIAVEL = /^[\p{L}_][\p{L}\p{N}_]{0,23}$/u;
const RESERVADAS = new Set(['P', 'E', 'T', 'OU', 'NAO']);

export function lerFormularioDeAvaliacao(campos: CamposDaAvaliacao, escala: number): Leitura<ValoresDaAvaliacao> {
  const erros: Record<string, string> = {};
  const nome = campos.nome.trim();
  if (nome === '') erros.nome = 'Dê um nome, como P1 ou Lista 2.';
  else if (nome.length > 80) erros.nome = 'Use no máximo 80 caracteres.';

  const tipo = campos.tipo.trim();
  if (tipo === '') erros.tipo = 'Diga o tipo, como Prova ou Atividade.';
  else if (tipo.length > 40) erros.tipo = 'Use no máximo 40 caracteres.';

  const peso = campos.peso.trim() === '' ? 1 : lerNumero(campos.peso);
  if (peso === null || peso > 1000) erros.peso = 'Use um peso de 0 a 1000.';

  let notaMaxima: number | undefined;
  if (campos.notaMaxima.trim() !== '') {
    const valor = lerNumero(campos.notaMaxima);
    if (valor === null || valor <= 0 || valor > 1000) erros.notaMaxima = 'Use um número maior que 0.';
    else if (valor !== escala) notaMaxima = valor;
  }

  let nota: number | null = null;
  if (campos.nota.trim() !== '') {
    nota = lerNumero(campos.nota);
    if (nota === null || nota > 1000) {
      erros.nota = 'Use um número, como 7,5.';
      nota = null;
    }
  }

  const variavel = campos.variavel.trim();
  if (variavel !== '') {
    const chave = variavel.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
    if (!VARIAVEL.test(variavel)) erros.variavel = 'Comece com letra e use só letras, números e _ (ex.: PSUB).';
    else if (RESERVADAS.has(chave)) erros.variavel = 'P, E, T, "ou" e "não" já são usados pelas fórmulas.';
  }

  if (Object.keys(erros).length > 0) return { ok: false, erros };
  return {
    ok: true,
    valor: { nome, tipo, peso: peso ?? 1, notaMaxima, nota, variavel: variavel === '' ? undefined : variavel },
  };
}

export type NotaDoCampo =
  | { readonly tipo: 'vazia' }
  | { readonly tipo: 'valida'; readonly nota: number }
  | { readonly tipo: 'invalida'; readonly mensagem: string };

/**
 * Nota digitada na lista de avaliações. Aceita passar da nota máxima (ponto
 * extra, que a tela avisa), até o limite do esquema (1000).
 */
export function lerNotaDoCampo(texto: string): NotaDoCampo {
  if (texto.trim() === '') return { tipo: 'vazia' };
  const nota = lerNumero(texto);
  if (nota === null) return { tipo: 'invalida', mensagem: 'Use um número, como 7,5.' };
  if (nota > 1000) return { tipo: 'invalida', mensagem: 'Use no máximo 1000.' };
  return { tipo: 'valida', nota };
}

export interface CamposDaParte {
  readonly nome: string;
  readonly creditos: string;
}

export function lerFormularioDaParte(
  campos: CamposDaParte,
): Leitura<{ readonly nome: string; readonly creditos: number }> {
  const erros: Record<string, string> = {};
  const nome = campos.nome.trim();
  if (nome === '') erros.nome = 'Dê um nome para a parte, como Cálculo.';
  else if (nome.length > 160) erros.nome = 'Use no máximo 160 caracteres.';
  const creditos = lerCreditos(campos.creditos, erros, 'creditos');
  if (Object.keys(erros).length > 0) return { ok: false, erros };
  return { ok: true, valor: { nome, creditos } };
}
