import { type InputHTMLAttributes, useId } from 'react';
import estilos from './CaixaDeSelecao.module.css';

export interface PropsCaixaDeSelecao extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  readonly rotulo: string;
  readonly dica?: string;
}

/** Caixa de marcar com rótulo clicável e dica ligada por aria-describedby. */
export function CaixaDeSelecao({ rotulo, dica, id, ...resto }: PropsCaixaDeSelecao) {
  const idGerado = useId();
  const idCaixa = id ?? idGerado;
  const idDica = `${idCaixa}-dica`;
  return (
    <div className={estilos.grupo}>
      <label htmlFor={idCaixa} className={estilos.caixa}>
        <input
          id={idCaixa}
          type="checkbox"
          className={estilos.marcador}
          aria-describedby={dica ? idDica : undefined}
          {...resto}
        />
        <span className={estilos.rotulo}>{rotulo}</span>
      </label>
      {dica && (
        <p id={idDica} className={estilos.dica}>
          {dica}
        </p>
      )}
    </div>
  );
}
