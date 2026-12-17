import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import estilos from './BotaoDeIcone.module.css';
import { classes } from './classes.ts';

export interface PropsBotaoDeIcone extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Nome do botão para leitores de tela (o ícone não tem texto). */
  readonly rotulo: string;
  readonly children: ReactNode;
  readonly ref?: Ref<HTMLButtonElement>;
}

/** Botão só com ícone, com alvo de toque de 48 px e nome acessível. */
export function BotaoDeIcone({ rotulo, children, className, ref, type = 'button', ...resto }: PropsBotaoDeIcone) {
  return (
    <button
      ref={ref}
      type={type === 'submit' ? 'submit' : 'button'}
      aria-label={rotulo}
      title={rotulo}
      className={classes(estilos.botao, className)}
      {...resto}
    >
      <span aria-hidden="true" className={estilos.icone}>
        {children}
      </span>
    </button>
  );
}
