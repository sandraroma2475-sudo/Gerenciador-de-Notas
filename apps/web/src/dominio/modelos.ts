import type { AvaliacaoDados, ComponenteDados, CriterioDados } from '@gerenciador/esquemas';

/*
 * Modelos de critério: só pontos de partida. Depois de escolher, dá para
 * apagar e acrescentar provas, listas e trabalhos, e mudar pesos e regras. O
 * critério de verdade é o que o professor publica no e-Disciplinas.
 */

export type IdDoModelo = 'provas_e_listas' | 'teorica' | 'laboratorio' | 'formula' | 'composta' | 'em_branco';

export interface ConteudoDoModelo {
  readonly criterio: CriterioDados;
  readonly avaliacoes: AvaliacaoDados[];
  readonly componentes?: ComponenteDados[];
}

export interface Modelo {
  readonly id: IdDoModelo;
  readonly nome: string;
  readonly descricao: string;
  readonly criar: (novoId: () => string) => ConteudoDoModelo;
}

/** Escala 0 a 10, aprovação com 5 e média com duas casas: o mais comum na USP. */
const BASE = { escala: 10, notaMinima: 5, casasDecimais: 2 } as const;

function avaliacao(novoId: () => string, nome: string, tipo: string, peso: number): AvaliacaoDados {
  return { id: novoId(), nome, tipo, nota: null, peso };
}

function varias(novoId: () => string, prefixo: string, tipo: string, quantas: number, peso = 1): AvaliacaoDados[] {
  return Array.from({ length: quantas }, (_, i) => avaliacao(novoId, `${prefixo} ${i + 1}`, tipo, peso));
}

export const MODELOS: readonly Modelo[] = [
  {
    id: 'provas_e_listas',
    nome: 'Provas e listas',
    descricao: 'Duas provas com peso 3 e quatro listas com peso 1, numa média ponderada.',
    criar: (novoId) => ({
      criterio: { ...BASE, estrategia: { tipo: 'ponderada' } },
      avaliacoes: [
        avaliacao(novoId, 'P1', 'Prova', 3),
        avaliacao(novoId, 'P2', 'Prova', 3),
        ...varias(novoId, 'Lista', 'Atividade', 4),
      ],
    }),
  },
  {
    id: 'teorica',
    nome: 'Teórica',
    descricao: 'Três provas com o mesmo peso.',
    criar: (novoId) => ({
      criterio: { ...BASE, estrategia: { tipo: 'ponderada' } },
      avaliacoes: [
        avaliacao(novoId, 'P1', 'Prova', 1),
        avaliacao(novoId, 'P2', 'Prova', 1),
        avaliacao(novoId, 'P3', 'Prova', 1),
      ],
    }),
  },
  {
    id: 'laboratorio',
    nome: 'Laboratório',
    descricao: 'Relatórios valem 60% e a prova 40%; o pior relatório é descartado.',
    criar: (novoId) => ({
      criterio: {
        ...BASE,
        estrategia: {
          tipo: 'porTipo',
          pesosPorTipo: { Relatório: 6, Prova: 4 },
          descartarMenores: { quantidade: 1, tipos: ['Relatório'] },
        },
      },
      avaliacoes: [...varias(novoId, 'Relatório', 'Relatório', 5), avaliacao(novoId, 'Prova', 'Prova', 1)],
    }),
  },
  {
    id: 'formula',
    nome: 'Fórmula com condição',
    descricao: 'Se a média das provas chegar a 5, as listas contam 30%; senão, vale só a média das provas.',
    criar: (novoId) => ({
      criterio: { ...BASE, estrategia: { tipo: 'formula', expressao: 'se(P >= 5; 0,7 * P + 0,3 * E; P)' } },
      avaliacoes: [
        avaliacao(novoId, 'P1', 'Prova', 1),
        avaliacao(novoId, 'P2', 'Prova', 1),
        ...varias(novoId, 'Lista', 'Atividade', 2),
      ],
    }),
  },
  {
    id: 'composta',
    nome: 'Composta (anual integrada)',
    descricao: 'Partes com créditos próprios valem 60% e as provas integradoras 40%.',
    criar: (novoId) => ({
      criterio: { ...BASE, estrategia: { tipo: 'composta', pesoComponentes: 60, pesoGerais: 40 } },
      componentes: [
        {
          id: novoId(),
          nome: 'Parte A',
          creditos: 2,
          estrategia: { tipo: 'ponderada' },
          avaliacoes: [avaliacao(novoId, 'Prova A1', 'Prova', 1), avaliacao(novoId, 'Prova A2', 'Prova', 1)],
        },
        {
          id: novoId(),
          nome: 'Parte B',
          creditos: 2,
          estrategia: { tipo: 'ponderada' },
          avaliacoes: [avaliacao(novoId, 'Prova B1', 'Prova', 1), avaliacao(novoId, 'Prova B2', 'Prova', 1)],
        },
      ],
      avaliacoes: [
        avaliacao(novoId, 'Prova integradora 1', 'Prova', 1),
        avaliacao(novoId, 'Prova integradora 2', 'Prova', 1),
      ],
    }),
  },
  {
    id: 'em_branco',
    nome: 'Em branco',
    descricao: 'Sem avaliações: você monta do zero.',
    criar: () => ({ criterio: { ...BASE, estrategia: { tipo: 'ponderada' } }, avaliacoes: [] }),
  },
];

export function modeloPorId(id: IdDoModelo): Modelo {
  const modelo = MODELOS.find((m) => m.id === id);
  if (!modelo) throw new Error(`Modelo desconhecido: ${id}`);
  return modelo;
}

/** Tipos de avaliação sugeridos nos formulários (a pessoa pode escrever outro). */
export const TIPOS_SUGERIDOS: readonly string[] = [
  'Prova',
  'Atividade',
  'Trabalho',
  'Relatório',
  'Lista',
  'Seminário',
  'Projeto',
  'Laboratório',
];
