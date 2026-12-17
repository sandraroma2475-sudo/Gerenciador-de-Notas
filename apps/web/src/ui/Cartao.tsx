import type { HTMLAttributes, ReactNode } from 'react';
import estilos from './Cartao.module.css';
import { classes } from './classes.ts';

type Elemento = 'div' | 'section' | 'article' | 'li';

export interface PropsCartao extends HTMLAttributes<HTMLElement> {
  readonly elemento?: Elemento;
  /** Inclina de leve ao passar o mouse, como uma folha (cartões clicáveis). */
  readonly levanta?: boolean;
  readonly children: ReactNode;
}

/** Folha de caderno: superfície clara com borda, onde ficam os conteúdos. */
export function Cartao({ elemento: Tag = 'div', levanta = false, className, children, ...resto }: PropsCartao) {
  return (
    <Tag className={classes(estilos.cartao, levanta && estilos.levanta, className)} {...resto}>
      {children}
    </Tag>
  );
}
