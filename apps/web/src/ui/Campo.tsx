import { type InputHTMLAttributes, type Ref, useId } from 'react';
import estilos from './Campo.module.css';
import { classes } from './classes.ts';

export interface PropsCampo extends InputHTMLAttributes<HTMLInputElement> {
  readonly rotulo: string;
  /** Some da tela mas continua para leitores de tela. */
  readonly rotuloOculto?: boolean;
  readonly dica?: string;
  readonly erro?: string | null;
  readonly ref?: Ref<HTMLInputElement>;
}

/** Campo de texto com rótulo, dica e erro ligados por aria-describedby. */
export function Campo({ rotulo, rotuloOculto = false, dica, erro, id, className, ref, ...resto }: PropsCampo) {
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
      <input
        ref={ref}
        id={idCampo}
        className={classes(estilos.campo, className)}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descritores}
        {...resto}
      />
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
