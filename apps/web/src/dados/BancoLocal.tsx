import type { ReactNode } from 'react';
import { abrirBanco, BANCO_LOCAL, type BancoDoApp } from './banco.ts';
import { ProvedorDeDados } from './contexto.tsx';

let banco: BancoDoApp | undefined;

/** O banco deste navegador, aberto uma vez só (o Dexie abre de fato na primeira consulta). */
export function bancoLocal(): BancoDoApp {
  banco ??= abrirBanco(BANCO_LOCAL);
  return banco;
}

/**
 * Dados guardados só neste navegador. Vale até as contas existirem (Etapa
 * 1.4); depois, cada conta tem o seu banco e a nuvem é a fonte principal.
 */
export function ProvedorDoBancoLocal({ children }: { readonly children: ReactNode }) {
  return (
    <ProvedorDeDados banco={bancoLocal()} modo="local">
      {children}
    </ProvedorDeDados>
  );
}
