import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import type { ReactNode } from 'react';
import estilos from './Janela.module.css';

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
  return (
    <Dialog.Root open={aberta} onOpenChange={aoMudar}>
      {gatilho && <Dialog.Trigger asChild>{gatilho}</Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Overlay className={estilos.veu} />
        <Dialog.Content className={estilos.janela} {...(descricao ? {} : { 'aria-describedby': undefined })}>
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
