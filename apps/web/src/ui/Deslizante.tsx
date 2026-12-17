import { Slider } from 'radix-ui';
import estilos from './Deslizante.module.css';

export interface PropsDeslizante {
  /** Nome do controle para leitores de tela (ex.: "Nota da P2"). */
  readonly rotulo: string;
  readonly valor: number;
  readonly aoMudar: (valor: number) => void;
  readonly min?: number;
  readonly max?: number;
  readonly passo?: number;
  /** Como o valor é lido em voz alta (ex.: "6,5"). */
  readonly textoDoValor?: (valor: number) => string;
  readonly desabilitado?: boolean;
}

/** Controle deslizante com setas, Page Up/Down, Home e End. */
export function Deslizante({
  rotulo,
  valor,
  aoMudar,
  min = 0,
  max = 10,
  passo = 0.1,
  textoDoValor,
  desabilitado = false,
}: PropsDeslizante) {
  return (
    <Slider.Root
      className={estilos.raiz}
      value={[valor]}
      onValueChange={([novo]) => {
        if (novo !== undefined) aoMudar(novo);
      }}
      min={min}
      max={max}
      step={passo}
      disabled={desabilitado}
    >
      <Slider.Track className={estilos.trilho}>
        <Slider.Range className={estilos.faixa} />
      </Slider.Track>
      <Slider.Thumb className={estilos.marcador} aria-label={rotulo} aria-valuetext={textoDoValor?.(valor)} />
    </Slider.Root>
  );
}
