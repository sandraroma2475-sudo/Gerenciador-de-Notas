import { X } from 'lucide-react';
import { Toast } from 'radix-ui';
import { createContext, type ReactNode, use, useCallback, useRef, useState } from 'react';
import estilos from './Avisos.module.css';

export interface NovoAviso {
  readonly texto: string;
  /** Ação opcional, como "Desfazer". */
  readonly acao?: { readonly rotulo: string; readonly aoClicar: () => void };
}

interface Aviso extends NovoAviso {
  readonly id: number;
  readonly duracao: number;
}

const ContextoDeAvisos = createContext<((aviso: NovoAviso) => void) | null>(null);

/** Mostra até 3 avisos por vez; com ação, o aviso fica mais tempo na tela. */
export function ProvedorDeAvisos({ children }: { readonly children: ReactNode }) {
  const [avisos, setAvisos] = useState<readonly Aviso[]>([]);
  const proximoId = useRef(1);

  const avisar = useCallback((novo: NovoAviso) => {
    const id = proximoId.current++;
    setAvisos((atuais) => [...atuais.slice(-2), { ...novo, id, duracao: novo.acao ? 8000 : 5000 }]);
  }, []);

  const remover = useCallback((id: number) => {
    setAvisos((atuais) => atuais.filter((aviso) => aviso.id !== id));
  }, []);

  return (
    <ContextoDeAvisos value={avisar}>
      <Toast.Provider swipeDirection="down" label="Avisos">
        {children}
        {avisos.map((aviso) => (
          <Toast.Root
            key={aviso.id}
            className={estilos.aviso}
            duration={aviso.duracao}
            onOpenChange={(aberto) => {
              if (!aberto) remover(aviso.id);
            }}
          >
            <Toast.Description className={estilos.texto}>{aviso.texto}</Toast.Description>
            {aviso.acao && (
              <Toast.Action asChild altText={aviso.acao.rotulo}>
                <button type="button" className={estilos.acao} onClick={aviso.acao.aoClicar}>
                  {aviso.acao.rotulo}
                </button>
              </Toast.Action>
            )}
            <Toast.Close className={estilos.fechar} aria-label="Fechar aviso">
              <X size={18} aria-hidden="true" />
            </Toast.Close>
          </Toast.Root>
        ))}
        <Toast.Viewport className={estilos.vitrine} />
      </Toast.Provider>
    </ContextoDeAvisos>
  );
}

/** Devolve a função que mostra um aviso. Precisa estar dentro do ProvedorDeAvisos. */
export function useAvisos() {
  const avisar = use(ContextoDeAvisos);
  if (avisar === null) throw new Error('useAvisos precisa estar dentro do ProvedorDeAvisos.');
  return avisar;
}
