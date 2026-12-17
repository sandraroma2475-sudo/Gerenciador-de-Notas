import type {
  BlocoAulaDados,
  CenarioDados,
  DisciplinaDados,
  EventoDados,
  PerfilDados,
  PeriodoDados,
} from '@gerenciador/esquemas';
import Dexie, { type EntityTable } from 'dexie';

/*
 * Banco local no IndexedDB (ADR 0015). Cada tabela guarda os registros no
 * formato dos esquemas, sem campos extras: o controle da sincronização (ADR
 * 0016) entra numa tabela própria na Etapa 1.5, numa versão nova do banco.
 */

export interface RegistroDePerfil {
  readonly id: 'perfil';
  readonly perfil: PerfilDados;
}

export type BancoDoApp = Dexie & {
  periodos: EntityTable<PeriodoDados, 'id'>;
  disciplinas: EntityTable<DisciplinaDados, 'id'>;
  cenarios: EntityTable<CenarioDados, 'id'>;
  blocos: EntityTable<BlocoAulaDados, 'id'>;
  eventos: EntityTable<EventoDados, 'id'>;
  perfil: EntityTable<RegistroDePerfil, 'id'>;
};

/** Dados deste navegador enquanto as contas não existem (Etapa 1.4 troca por um banco por conta). */
export const BANCO_LOCAL = 'gerenciador-local';

/** Banco da demonstração: recriado a cada entrada e nunca sincronizado. */
export const BANCO_DA_DEMONSTRACAO = 'gerenciador-demonstracao';

export function abrirBanco(nome: string): BancoDoApp {
  const banco = new Dexie(nome) as BancoDoApp;
  banco.version(1).stores({
    periodos: 'id, ano',
    disciplinas: 'id, periodoId',
    cenarios: 'id, disciplinaId',
    blocos: 'id, disciplinaId',
    eventos: 'id, data, disciplinaId',
    perfil: 'id',
  });
  return banco;
}
