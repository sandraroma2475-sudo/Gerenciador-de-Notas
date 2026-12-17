import type { Situacao } from '@gerenciador/motor-notas';
import type { ReactNode } from 'react';
import estilos from './EtiquetaDeSituacao.module.css';

/** Etiqueta colorida da situação; o texto sempre vem escrito (a cor nunca é o único sinal). */
export function EtiquetaDeSituacao({
  situacao,
  children,
}: {
  readonly situacao: Situacao;
  readonly children: ReactNode;
}) {
  return (
    <span className={estilos.etiqueta} data-situacao={situacao}>
      {children}
    </span>
  );
}
