import { useEffect, useRef, useState } from 'react';
import { interpolar, prefereMenosMovimento } from './numero-animado.ts';

/** Acompanha `alvo` com uma animação curta; com "reduzir movimento", pula direto. */
export function useNumeroAnimado(alvo: number, duracaoMs = 600): number {
  const [atual, setAtual] = useState(alvo);
  const atualRef = useRef(alvo);

  useEffect(() => {
    const de = atualRef.current;
    if (de === alvo || prefereMenosMovimento()) {
      atualRef.current = alvo;
      setAtual(alvo);
      return;
    }
    let quadro = 0;
    const inicio = performance.now();
    const passo = (agora: number) => {
      const progresso = (agora - inicio) / duracaoMs;
      const valor = interpolar(de, alvo, progresso);
      atualRef.current = valor;
      setAtual(valor);
      if (progresso < 1) quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [alvo, duracaoMs]);

  return atual;
}

/**
 * Número que "se escreve" até o valor novo. Leitores de tela recebem só o valor
 * final, sem os intermediários.
 */
export function NumeroQueConta({
  valor,
  formatar,
  className,
}: {
  readonly valor: number;
  readonly formatar: (valor: number) => string;
  readonly className?: string;
}) {
  const atual = useNumeroAnimado(valor);
  return (
    <span className={className}>
      <span aria-hidden="true">{formatar(atual)}</span>
      <span className="so-leitor">{formatar(valor)}</span>
    </span>
  );
}
