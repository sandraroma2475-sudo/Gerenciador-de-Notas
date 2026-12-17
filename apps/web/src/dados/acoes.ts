import type { DisciplinaDados } from '@gerenciador/esquemas';
import { useCallback } from 'react';
import { useAvisos } from '../ui/index.ts';
import { useDados } from './contexto.tsx';
import { textoDoErroAoSalvar } from './erros.ts';
import { atualizarDisciplina, type Mudanca, type NotaDeCenario } from './repositorio.ts';

/**
 * Muda a disciplina aberta e mostra um aviso se der errado. Devolve a mudança
 * (para o "Desfazer") ou `null` se não salvou.
 */
export function useMudarDisciplina(id: string) {
  const { banco } = useDados();
  const avisar = useAvisos();
  return useCallback(
    async (
      transformar: (disciplina: DisciplinaDados) => DisciplinaDados,
      devolver: readonly NotaDeCenario[] = [],
    ): Promise<Mudanca | null> => {
      try {
        return await atualizarDisciplina(banco, id, transformar, devolver);
      } catch (erro) {
        avisar({ texto: textoDoErroAoSalvar(erro) });
        return null;
      }
    },
    [banco, id, avisar],
  );
}
