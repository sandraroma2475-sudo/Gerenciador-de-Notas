import type { ReactNode } from 'react';
import { Botao } from './Botao.tsx';
import { FecharJanela, Janela } from './Janela.tsx';

export interface PropsJanelaDeConfirmacao {
  readonly aberta: boolean;
  readonly aoMudar: (aberta: boolean) => void;
  readonly titulo: string;
  readonly descricao?: string;
  readonly rotuloConfirmar: string;
  readonly aoConfirmar: () => void;
  /** A ação apaga algo: o botão fica com a cor de perigo. */
  readonly perigo?: boolean;
  readonly children?: ReactNode;
}

/** Pergunta antes de uma ação grande. "Cancelar" vem primeiro e é o caminho seguro. */
export function JanelaDeConfirmacao({
  aberta,
  aoMudar,
  titulo,
  descricao,
  rotuloConfirmar,
  aoConfirmar,
  perigo = false,
  children,
}: PropsJanelaDeConfirmacao) {
  return (
    <Janela
      titulo={titulo}
      {...(descricao ? { descricao } : {})}
      aberta={aberta}
      aoMudar={aoMudar}
      acoes={
        <>
          <FecharJanela>
            <Botao variante="contorno">Cancelar</Botao>
          </FecharJanela>
          <Botao variante={perigo ? 'perigo' : 'principal'} onClick={aoConfirmar}>
            {rotuloConfirmar}
          </Botao>
        </>
      }
    >
      {children}
    </Janela>
  );
}
