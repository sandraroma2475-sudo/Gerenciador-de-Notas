import type { CenarioDados, DisciplinaDados, PeriodoDados } from '@gerenciador/esquemas';
import { useLiveQuery } from 'dexie-react-hooks';
import { useDados } from './contexto.tsx';

/*
 * Consultas que se atualizam sozinhas quando o banco muda (ADR 0015).
 * `undefined` = ainda carregando.
 */

export function usePeriodos(): readonly PeriodoDados[] | undefined {
  const { banco } = useDados();
  return useLiveQuery(() => banco.periodos.toArray(), [banco]);
}

export function useDisciplinas(): readonly DisciplinaDados[] | undefined {
  const { banco } = useDados();
  return useLiveQuery(() => banco.disciplinas.toArray(), [banco]);
}

/** A disciplina, `null` se não existe (ou foi apagada), `undefined` enquanto carrega. */
export function useDisciplina(id: string): DisciplinaDados | null | undefined {
  const { banco } = useDados();
  return useLiveQuery(async () => (await banco.disciplinas.get(id)) ?? null, [banco, id]);
}

export function useCenariosDaDisciplina(id: string): readonly CenarioDados[] | undefined {
  const { banco } = useDados();
  return useLiveQuery(() => banco.cenarios.where('disciplinaId').equals(id).toArray(), [banco, id]);
}
