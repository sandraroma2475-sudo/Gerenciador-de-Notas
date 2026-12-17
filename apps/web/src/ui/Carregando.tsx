import estilos from './Carregando.module.css';

/** Indicador de carregamento (traço de lápis) com texto anunciado aos leitores de tela. */
export function Carregando({ texto = 'carregando…' }: { readonly texto?: string }) {
  return (
    <div className={estilos.carregando} role="status">
      <div className={estilos.lapis} aria-hidden="true" />
      <span className={estilos.texto}>{texto}</span>
    </div>
  );
}
