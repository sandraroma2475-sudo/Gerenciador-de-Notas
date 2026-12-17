import { type Ref, type SelectHTMLAttributes, useId } from 'react';
import estilos from './Campo.module.css';
import { classes } from './classes.ts';

export interface PropsSelecao extends SelectHTMLAttributes<HTMLSelectElement> {
  readonly rotulo: string;
  readonly rotuloOculto?: boolean;
  readonly dica?: string;
  readonly erro?: string | null;
  readonly ref?: Ref<HTMLSelectElement>;
}

/** Lista de escolha nativa (abre o seletor do próprio celular), com rótulo, dica e erro. */
export function Selecao({
  rotulo,
  rotuloOculto = false,
  dica,
  erro,
  id,
  className,
  ref,
  children,
  ...resto
}: PropsSelecao) {
  const idGerado = useId();
  const idCampo = id ?? idGerado;
  const idDica = `${idCampo}-dica`;
  const idErro = `${idCampo}-erro`;
  const descritores = [dica ? idDica : '', erro ? idErro : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className={estilos.grupo}>
      <label htmlFor={idCampo} className={rotuloOculto ? 'so-leitor' : estilos.rotulo}>
        {rotulo}
      </label>
      <select
        ref={ref}
        id={idCampo}
        className={classes(estilos.campo, estilos.selecao, className)}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descritores}
        {...resto}
      >
        {children}
      </select>
      {dica && (
        <p id={idDica} className={estilos.dica}>
          {dica}
        </p>
      )}
      {erro && (
        <p id={idErro} className={estilos.erro}>
          {erro}
        </p>
      )}
    </div>
  );
}
