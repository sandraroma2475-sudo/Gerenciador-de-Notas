import { createContext, type ReactNode, use, useMemo } from 'react';
import type { BancoDoApp } from './banco.ts';

/** De onde vêm os dados da tela: deste navegador ou da demonstração (que nunca é salva na conta). */
export type ModoDosDados = 'local' | 'demonstracao';

interface ContextoDosDados {
  readonly banco: BancoDoApp;
  readonly modo: ModoDosDados;
}

const Contexto = createContext<ContextoDosDados | null>(null);

export function ProvedorDeDados({
  banco,
  modo,
  children,
}: {
  readonly banco: BancoDoApp;
  readonly modo: ModoDosDados;
  readonly children: ReactNode;
}) {
  const valor = useMemo(() => ({ banco, modo }), [banco, modo]);
  return <Contexto value={valor}>{children}</Contexto>;
}

/** Banco e modo da tela atual. Precisa estar dentro do ProvedorDeDados (a área do app). */
export function useDados(): ContextoDosDados {
  const valor = use(Contexto);
  if (valor === null) throw new Error('useDados precisa estar dentro do ProvedorDeDados.');
  return valor;
}
