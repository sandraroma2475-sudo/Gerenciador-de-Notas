/**
 * Dados de exemplo para os testes. Tudo inventado: nenhuma nota real.
 * Os nomes e códigos de disciplina são públicos (JupiterWeb).
 */
import type { Dados } from '../src/index.ts';

/** Gerador de ids previsível: id-1, id-2... */
export function idsEmSequencia(): () => string {
  let n = 0;
  return () => {
    n += 1;
    return `id-${n}`;
  };
}

export function dadosDeExemplo(): Dados {
  return {
    perfil: { curso: { nome: 'Engenharia de Minas' }, anoIngresso: 2025 },
    periodos: [
      { id: 'p1', ano: 2025, tipo: 'primeiro_semestre' },
      { id: 'p2', ano: 2026, tipo: 'primeiro_semestre', planejado: true },
    ],
    disciplinas: [
      {
        id: 'd1',
        periodoId: 'p1',
        codigo: 'MAC2166',
        nome: 'Introdução à Computação',
        creditos: { aula: 4, trabalho: 0 },
        origem: 'manual',
        criterio: {
          escala: 10,
          notaMinima: 5,
          casasDecimais: 1,
          estrategia: { tipo: 'formula', expressao: 'MP = (P1 + 2 * P2) / 3\nse(MP >= 5; 0,8 * MP + 0,2 * E; MP)' },
        },
        avaliacoes: [
          { id: 'a1', nome: 'P1', tipo: 'Prova', nota: 6.5, peso: 1, data: '2025-04-10' },
          { id: 'a2', nome: 'P2', tipo: 'Prova', nota: null, peso: 2 },
          { id: 'a3', nome: 'EP1', tipo: 'Atividade', nota: 9, peso: 1 },
          { id: 'a4', nome: 'Substitutiva', tipo: 'Prova', variavel: 'PSUB', nota: null, peso: 0, ativa: false },
        ],
        frequencia: { faltas: 2, presencaMinima: 0.7 },
      },
    ],
    blocos: [{ id: 'b1', disciplinaId: 'd1', dia: 'seg', inicio: '08:00', fim: '09:40', sala: 'B-01', ativa: true }],
    eventos: [{ id: 'e1', data: '2025-04-10', tipo: 'prova', disciplinaId: 'd1', titulo: 'P1' }],
    cenarios: [{ id: 'c1', nome: 'Otimista', disciplinaId: 'd1', notas: { a2: 8 } }],
  };
}
