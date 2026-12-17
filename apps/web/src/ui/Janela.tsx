import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { type ReactNode, useEffect, useRef } from 'react';
import { travarFundo } from './fundo.ts';
import estilos from './Janela.module.css';

/** Montado só com a janela aberta: trava o fundo enquanto existir. */
function TravaDoFundo() {
  useEffect(() => travarFundo(), []);
  return null;
}

export interface PropsJanela {
  readonly titulo: string;
  readonly descricao?: string;
  readonly children: ReactNode;
  /** Botões do rodapé (o principal por último). */
  readonly acoes?: ReactNode;
  /** Elemento que abre a janela (para uso sem estado controlado). */
  readonly gatilho?: ReactNode;
  readonly aberta?: boolean;
  readonly aoMudar?: (aberta: boolean) => void;
}

/** Janela modal: painel que sobe de baixo no celular, cartão central no computador. */
export function Janela({ titulo, descricao, children, acoes, gatilho, aberta, aoMudar }: PropsJanela) {
  // Sem `gatilho`, o Radix não sabe para onde devolver o foco ao fechar: guardamos
  // o elemento que estava com o foco quando a janela abriu (o botão que a abriu).
  const focoAnterior = useRef<HTMLElement | null>(null);
  return (
    <Dialog.Root open={aberta} onOpenChange={aoMudar}>
      {gatilho && <Dialog.Trigger asChild>{gatilho}</Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Overlay className={estilos.veu} />
        <Dialog.Content
          className={estilos.janela}
          {...(descricao ? {} : { 'aria-describedby': undefined })}
          onOpenAutoFocus={() => {
            focoAnterior.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          }}
          onCloseAutoFocus={(evento) => {
            const alvo = focoAnterior.current;
            focoAnterior.current = null;
            if (!gatilho && alvo?.isConnected) {
              evento.preventDefault();
              alvo.focus();
            }
          }}
        >
          <TravaDoFundo />
          <div className={estilos.cabecalho}>
            <Dialog.Title className={estilos.titulo}>{titulo}</Dialog.Title>
            <Dialog.Close className={estilos.fechar} aria-label="Fechar">
              <X size={20} aria-hidden="true" />
            </Dialog.Close>
          </div>
          {descricao && <Dialog.Description className={estilos.descricao}>{descricao}</Dialog.Description>}
          <div className={estilos.corpo}>{children}</div>
          {acoes && <div className={estilos.acoes}>{acoes}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Botão ou link que fecha a janela ao ser usado (envolva o elemento). */
export function FecharJanela({ children }: { readonly children: ReactNode }) {
  return <Dialog.Close asChild>{children}</Dialog.Close>;
}

/**
 * Rodapé com os botões, para usar dentro de um <form> na janela (assim o botão
 * de enviar fica no formulário). Ponha o botão principal por último.
 */
export function AcoesDaJanela({ children }: { readonly children: ReactNode }) {
  return <div className={estilos.acoes}>{children}</div>;
}
