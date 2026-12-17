import { formatarNumero } from '@gerenciador/motor-notas';
import { type InputHTMLAttributes, useEffect, useRef, useState } from 'react';
import { lerNumero } from '../../../dominio/formularios.ts';
import { Campo } from '../../../ui/index.ts';

export interface PropsCampoNumerico
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'min' | 'max' | 'type'> {
  readonly rotulo: string;
  readonly rotuloOculto?: boolean;
  readonly dica?: string;
  readonly valor: number;
  readonly aoMudar: (valor: number) => void;
  readonly min?: number;
  readonly max?: number;
  readonly inteiro?: boolean;
}

/**
 * Número no formato brasileiro que nunca deixa um valor inválido para trás:
 * cada valor válido é enviado na hora; ao sair do campo com um texto inválido,
 * ele volta ao último valor válido e diz isso.
 */
export function CampoNumerico({
  valor,
  aoMudar,
  min = 0,
  max = 1000,
  inteiro = false,
  onFocus,
  onBlur,
  ...resto
}: PropsCampoNumerico) {
  const [texto, setTexto] = useState(() => formatarNumero(valor));
  const [erro, setErro] = useState<string | null>(null);
  const focado = useRef(false);

  // Valor mudado por fora (ex.: "Desfazer mudanças"): o campo acompanha.
  useEffect(() => {
    if (!focado.current) setTexto(formatarNumero(valor));
  }, [valor]);

  const ler = (t: string): number | null => {
    const numero = lerNumero(t);
    if (numero === null || numero < min || numero > max) return null;
    return inteiro && !Number.isInteger(numero) ? null : numero;
  };

  return (
    <Campo
      inputMode={inteiro ? 'numeric' : 'decimal'}
      autoComplete="off"
      value={texto}
      erro={erro}
      onFocus={(evento) => {
        focado.current = true;
        onFocus?.(evento);
      }}
      onChange={(evento) => {
        const novo = evento.target.value;
        setTexto(novo);
        const numero = ler(novo);
        if (numero !== null) {
          setErro(null);
          if (numero !== valor) aoMudar(numero);
        }
      }}
      onBlur={(evento) => {
        focado.current = false;
        if (ler(texto) === null) {
          const tipo = inteiro ? 'um número inteiro' : 'um número';
          setErro(`Use ${tipo} de ${formatarNumero(min)} a ${formatarNumero(max)}. Ficou ${formatarNumero(valor)}.`);
        }
        setTexto(formatarNumero(valor));
        onBlur?.(evento);
      }}
      {...resto}
    />
  );
}
