import { DropdownMenu } from 'radix-ui';
import { createContext, type ReactNode, use, useCallback, useMemo, useRef } from 'react';
import { classes } from './classes.ts';
import estilos from './Menu.module.css';

/** Guarda a ação de um item que abre janela, para rodar só depois de o menu fechar. */
const ContextoDoMenu = createContext<((acao: () => void) => void) | null>(null);

export interface PropsMenu {
  /** Botão que abre o menu (precisa ter nome acessível). */
  readonly gatilho: ReactNode;
  readonly children: ReactNode;
  readonly alinhamento?: 'start' | 'center' | 'end';
}

/**
 * Menu suspenso com teclado (setas, Home, End, Esc) e foco gerenciados pelo
 * Radix. Não é modal: o resto da página não fica escondido enquanto ele está
 * aberto (um clique fora ou Esc fecha).
 */
export function Menu({ gatilho, children, alinhamento = 'end' }: PropsMenu) {
  const pendente = useRef<(() => void) | null>(null);
  const adiar = useCallback((acao: () => void) => {
    pendente.current = acao;
  }, []);
  const contexto = useMemo(() => adiar, [adiar]);

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>{gatilho}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className={estilos.menu}
          align={alinhamento}
          sideOffset={6}
          collisionPadding={8}
          onCloseAutoFocus={() => {
            // O Radix devolve o foco ao gatilho logo depois; a janela abre em seguida e,
            // ao fechar, volta o foco para ele (e não para um item que já sumiu).
            const acao = pendente.current;
            pendente.current = null;
            if (acao) window.setTimeout(acao, 0);
          }}
        >
          <ContextoDoMenu value={contexto}>{children}</ContextoDoMenu>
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
  /** O item abre uma janela: a ação espera o menu fechar e o foco voltar ao gatilho. */
  readonly abreJanela?: boolean;
}

export function ItemDeMenu({
  children,
  aoEscolher,
  perigo = false,
  desabilitado = false,
  comoFilho = false,
  abreJanela = false,
}: PropsItemDeMenu) {
  const adiar = use(ContextoDoMenu);
  const escolher = aoEscolher && abreJanela && adiar ? () => adiar(aoEscolher) : aoEscolher;
  return (
    <DropdownMenu.Item
      className={classes(estilos.item, perigo && estilos.perigo)}
      onSelect={escolher}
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
