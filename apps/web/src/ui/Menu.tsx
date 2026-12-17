import { DropdownMenu } from 'radix-ui';
import type { ReactNode } from 'react';
import { classes } from './classes.ts';
import estilos from './Menu.module.css';

export interface PropsMenu {
  /** Botão que abre o menu (precisa ter nome acessível). */
  readonly gatilho: ReactNode;
  readonly children: ReactNode;
  readonly alinhamento?: 'start' | 'center' | 'end';
}

/** Menu suspenso com teclado (setas, Home, End, Esc) e foco gerenciados pelo Radix. */
export function Menu({ gatilho, children, alinhamento = 'end' }: PropsMenu) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{gatilho}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className={estilos.menu} align={alinhamento} sideOffset={6} collisionPadding={8}>
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export interface PropsItemDeMenu {
  readonly children: ReactNode;
  readonly aoEscolher?: () => void;
  /** Ação que apaga algo. */
  readonly perigo?: boolean;
  readonly desabilitado?: boolean;
  /** Use com um único filho, como um <Link>, para o item navegar. */
  readonly comoFilho?: boolean;
}

export function ItemDeMenu({
  children,
  aoEscolher,
  perigo = false,
  desabilitado = false,
  comoFilho = false,
}: PropsItemDeMenu) {
  return (
    <DropdownMenu.Item
      className={classes(estilos.item, perigo && estilos.perigo)}
      onSelect={aoEscolher}
      disabled={desabilitado}
      asChild={comoFilho}
    >
      {children}
    </DropdownMenu.Item>
  );
}

export function SeparadorDeMenu() {
  return <DropdownMenu.Separator className={estilos.separador} />;
}
