import { type Ref, type TextareaHTMLAttributes, useId } from 'react';
import estilos from './Campo.module.css';
import { classes } from './classes.ts';

export interface PropsAreaDeTexto extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  readonly rotulo: string;
  readonly dica?: string;
  readonly erro?: string | null;
  readonly ref?: Ref<HTMLTextAreaElement>;
}

/** Campo de várias linhas (ex.: a fórmula), com rótulo, dica e erro. */
export function AreaDeTexto({ rotulo, dica, erro, id, className, ref, ...resto }: PropsAreaDeTexto) {
  const idGerado = useId();
  const idCampo = id ?? idGerado;
  const idDica = `${idCampo}-dica`;
  const idErro = `${idCampo}-erro`;
  const descritores = [dica ? idDica : '', erro ? idErro : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className={estilos.grupo}>
      <label htmlFor={idCampo} className={estilos.rotulo}>
        {rotulo}
      </label>
      <textarea
        ref={ref}
        id={idCampo}
        className={classes(estilos.campo, estilos.area, className)}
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
