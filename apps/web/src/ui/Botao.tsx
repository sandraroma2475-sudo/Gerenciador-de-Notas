import { createLink } from '@tanstack/react-router';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import estilos from './Botao.module.css';
import { classes } from './classes.ts';

export type VarianteBotao = 'principal' | 'secundario' | 'contorno' | 'perigo';
export type TamanhoBotao = 'compacto' | 'normal' | 'grande';

interface Aparencia {
  readonly variante?: VarianteBotao;
  readonly tamanho?: TamanhoBotao;
  readonly larguraTotal?: boolean;
}

/** Classes de um botão do Caderno, para usar em elementos que não são <button>. */
export function classesDeBotao(
  { variante = 'principal', tamanho = 'normal', larguraTotal = false }: Aparencia,
  extra?: string,
) {
  return classes(
    estilos.botao,
    estilos[variante],
    tamanho !== 'normal' && estilos[tamanho],
    larguraTotal && estilos.larguraTotal,
    extra,
  );
}

export interface PropsBotao extends ButtonHTMLAttributes<HTMLButtonElement>, Aparencia {
  readonly icone?: ReactNode;
  /** Enquanto true, o botão fica desabilitado e mostra `textoCarregando`. */
  readonly carregando?: boolean;
  readonly textoCarregando?: string;
  readonly ref?: Ref<HTMLButtonElement>;
}

export function Botao({
  variante,
  tamanho,
  larguraTotal,
  icone,
  carregando = false,
  textoCarregando = 'Aguarde…',
  className,
  children,
  type = 'button',
  disabled,
  ref,
  ...resto
}: PropsBotao) {
  return (
    <button
      ref={ref}
      type={type === 'submit' ? 'submit' : type === 'reset' ? 'reset' : 'button'}
      className={classesDeBotao({ variante, tamanho, larguraTotal }, className)}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      {...resto}
    >
      {icone && (
        <span className={estilos.icone} aria-hidden="true">
          {icone}
        </span>
      )}
      {carregando ? textoCarregando : children}
    </button>
  );
}

interface PropsAncoraBotao extends AnchorHTMLAttributes<HTMLAnchorElement>, Aparencia {
  readonly icone?: ReactNode;
  readonly ref?: Ref<HTMLAnchorElement>;
}

function AncoraBotao({ variante, tamanho, larguraTotal, icone, className, children, ref, ...resto }: PropsAncoraBotao) {
  return (
    <a ref={ref} className={classesDeBotao({ variante, tamanho, larguraTotal }, className)} {...resto}>
      {icone && (
        <span className={estilos.icone} aria-hidden="true">
          {icone}
        </span>
      )}
      {children}
    </a>
  );
}

/** Link de rota com aparência de botão (mantém a checagem de tipos das rotas). */
export const BotaoLink = createLink(AncoraBotao);
