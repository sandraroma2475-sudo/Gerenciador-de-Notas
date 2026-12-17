import type { AvaliacaoDados } from '@gerenciador/esquemas';
import { formatarNumero } from '@gerenciador/motor-notas';
import { useEffect, useId, useRef, useState } from 'react';
import { lerNotaDoCampo } from '../../../dominio/formularios.ts';
import estilos from './CampoDeNota.module.css';

function textoDaNota(nota: number | null): string {
  return nota === null ? '' : formatarNumero(nota);
}

/** Visto que se desenha ao salvar. */
function Visto() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path
        className="visto"
        d="M4 10.5 L8.5 15 L16 5.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export interface PropsCampoDeNota {
  readonly avaliacao: AvaliacaoDados;
  readonly notaMaxima: number;
  /** Grava a nota; devolve `true` se salvou. */
  readonly aoSalvar: (nota: number | null) => Promise<boolean>;
}

/**
 * Nota de uma avaliação, salva ao sair do campo ou apertar Enter. Esc desfaz o
 * que foi digitado. Um visto confirma que salvou.
 */
export function CampoDeNota({ avaliacao, notaMaxima, aoSalvar }: PropsCampoDeNota) {
  const id = useId();
  const idErro = `${id}-erro`;
  const idAviso = `${id}-aviso`;
  const [texto, setTexto] = useState(() => textoDaNota(avaliacao.nota));
  const [erro, setErro] = useState<string | null>(null);
  const [salvo, setSalvo] = useState(false);
  const editando = useRef(false);
  // Última nota gravada: Enter e depois sair do campo não gravam duas vezes.
  const gravada = useRef(avaliacao.nota);

  // A nota mudou por fora (ex.: "Desfazer"): o campo acompanha, se não estiver sendo editado.
  useEffect(() => {
    gravada.current = avaliacao.nota;
    if (!editando.current) setTexto(textoDaNota(avaliacao.nota));
  }, [avaliacao.nota]);

  useEffect(() => {
    if (!salvo) return;
    const tempo = window.setTimeout(() => setSalvo(false), 2500);
    return () => window.clearTimeout(tempo);
  }, [salvo]);

  async function confirmar() {
    editando.current = false;
    const lida = lerNotaDoCampo(texto);
    if (lida.tipo === 'invalida') {
      setErro(lida.mensagem);
      return;
    }
    setErro(null);
    const nota = lida.tipo === 'vazia' ? null : lida.nota;
    setTexto(textoDaNota(nota));
    if (nota === gravada.current) return;
    gravada.current = nota;
    if (await aoSalvar(nota)) setSalvo(true);
    else gravada.current = avaliacao.nota;
  }

  const lida = lerNotaDoCampo(texto);
  const pontoExtra = lida.tipo === 'valida' && lida.nota > notaMaxima;
  const descritores = [erro ? idErro : '', pontoExtra ? idAviso : ''].filter(Boolean).join(' ') || undefined;

  return (
    <div className={estilos.nota}>
      <div className={estilos.linha}>
        <span className={estilos.caixa}>
          <input
            id={id}
            className={estilos.campo}
            inputMode="decimal"
            autoComplete="off"
            enterKeyHint="done"
            aria-label={`Nota de ${avaliacao.nome}, de 0 a ${formatarNumero(notaMaxima)}`}
            aria-invalid={erro ? true : undefined}
            aria-describedby={descritores}
            placeholder="–"
            value={texto}
            onFocus={() => {
              editando.current = true;
            }}
            onChange={(evento) => {
              setTexto(evento.target.value);
              setSalvo(false);
            }}
            onBlur={() => void confirmar()}
            onKeyDown={(evento) => {
              if (evento.key === 'Enter') {
                evento.preventDefault();
                void confirmar();
              } else if (evento.key === 'Escape') {
                setTexto(textoDaNota(avaliacao.nota));
                setErro(null);
              }
            }}
          />
          {/* O visto aparece dentro do campo, à esquerda (a nota fica à direita). */}
          <span role="status" className={estilos.salvo}>
            {salvo && (
              <>
                <Visto />
                <span className="so-leitor">Nota de {avaliacao.nome} salva.</span>
              </>
            )}
          </span>
        </span>
        <span className={estilos.maximo} aria-hidden="true">
          / {formatarNumero(notaMaxima)}
        </span>
      </div>
      {erro && (
        <p id={idErro} className={estilos.erro}>
          {erro}
        </p>
      )}
      {pontoExtra && !erro && (
        <p id={idAviso} className={estilos.aviso}>
          Passa da nota máxima: conta como ponto extra.
        </p>
      )}
    </div>
  );
}
