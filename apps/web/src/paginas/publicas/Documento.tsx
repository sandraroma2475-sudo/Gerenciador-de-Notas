import type { ReactNode } from 'react';
import { dataBrasileira } from '../../utilidades/datas.ts';
import { useTitulo } from '../../utilidades/titulo.ts';
import estilos from './Documento.module.css';

export { estilos as estilosDoDocumento };

/** Página de leitura com título, resumo e, se for rascunho, o aviso de versão preliminar. */
export function Documento({
  titulo,
  resumo,
  versaoPreliminar,
  children,
}: {
  readonly titulo: string;
  readonly resumo?: ReactNode;
  /** Data (AAAA-MM-DD) da versão preliminar; mostra o aviso de revisão. */
  readonly versaoPreliminar?: string;
  readonly children: ReactNode;
}) {
  useTitulo(titulo);
  return (
    <article className={estilos.documento}>
      <header className={estilos.cabecalho}>
        <h1>{titulo}</h1>
        {resumo && <p className={estilos.resumo}>{resumo}</p>}
        {versaoPreliminar && (
          <p className={estilos.preliminar}>
            Versão preliminar de {dataBrasileira(versaoPreliminar)}, em revisão antes do lançamento.
          </p>
        )}
      </header>
      <div className={estilos.corpo}>{children}</div>
    </article>
  );
}
