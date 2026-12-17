import type { ReactNode } from 'react';
import estilos from './EstadoVazio.module.css';

/** Rabisco de caderno aberto com lápis, para telas sem conteúdo ainda. */
function Rabisco() {
  return (
    <svg className={estilos.desenho} width="120" height="90" viewBox="0 0 120 90" aria-hidden="true" focusable="false">
      <path
        d="M10 20 Q 35 12 60 20 Q 85 12 110 20 L 110 78 Q 85 70 60 78 Q 35 70 10 78 Z"
        fill="var(--superficie)"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M60 20 L60 78" stroke="currentColor" strokeWidth="2" />
      <path
        d="M20 34 H50 M20 44 H46 M20 54 H50 M70 34 H100 M70 44 H94"
        stroke="var(--borda-campo)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M78 62 L104 36 L110 42 L84 68 L76 70 Z" fill="var(--marca)" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export function EstadoVazio({
  titulo,
  texto,
  acao,
  nivel = 2,
}: {
  readonly titulo: string;
  readonly texto?: string;
  readonly acao?: ReactNode;
  /** Nível do título: 1 quando o estado vazio é a página inteira (ex.: 404). */
  readonly nivel?: 1 | 2;
}) {
  const Titulo = nivel === 1 ? 'h1' : 'h2';
  return (
    <div className={estilos.vazio}>
      <Rabisco />
      <Titulo className={estilos.titulo}>{titulo}</Titulo>
      {texto && <p className={estilos.texto}>{texto}</p>}
      {acao && <div className={estilos.acao}>{acao}</div>}
    </div>
  );
}
