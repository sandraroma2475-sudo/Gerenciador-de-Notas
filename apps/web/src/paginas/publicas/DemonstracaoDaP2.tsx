import {
  type Avaliacao,
  type Criterio,
  calcularMedia,
  calcularNotaNecessaria,
  type DisciplinaCalculo,
  formatarNumero,
} from '@gerenciador/motor-notas';
import { useEffect, useMemo, useState } from 'react';
import { formatarMedia, textoDaSituacao, textoNotaNecessaria } from '../../apresentacao.ts';
import { classes, Deslizante, EtiquetaDeSituacao, NumeroQueConta } from '../../ui/index.ts';
import estilos from './DemonstracaoDaP2.module.css';

const CRITERIO: Criterio = { escala: 10, notaMinima: 5, casasDecimais: 2, estrategia: { tipo: 'ponderada' } };

const AVALIACOES: readonly Avaliacao[] = [
  { id: 'p1', nome: 'P1', tipo: 'Prova', nota: 4.5, peso: 3 },
  { id: 'p2', nome: 'P2', tipo: 'Prova', nota: null, peso: 3 },
  { id: 'l1', nome: 'Lista 1', tipo: 'Atividade', nota: 9, peso: 1 },
  { id: 'l2', nome: 'Lista 2', tipo: 'Atividade', nota: 6, peso: 1 },
];

const SEM_P2: DisciplinaCalculo = { criterio: CRITERIO, avaliacoes: AVALIACOES };

/** Repete `valor` só depois de `atrasoMs` sem mudanças (para anunciar sem atropelar). */
function useValorQuieto<T>(valor: T, atrasoMs: number): T {
  const [quieto, setQuieto] = useState(valor);
  useEffect(() => {
    const espera = setTimeout(() => setQuieto(valor), atrasoMs);
    return () => clearTimeout(espera);
  }, [valor, atrasoMs]);
  return quieto;
}

/**
 * A demonstração da página inicial: arrastar a nota da P2 e ver a média mudar,
 * calculada pelo mesmo motor de notas do app.
 */
export function DemonstracaoDaP2() {
  const [notaP2, setNotaP2] = useState(3);

  const disciplina = useMemo<DisciplinaCalculo>(
    () => ({ criterio: CRITERIO, avaliacoes: AVALIACOES.map((a) => (a.id === 'p2' ? { ...a, nota: notaP2 } : a)) }),
    [notaP2],
  );
  const resultado = calcularMedia(disciplina);
  const necessaria = useMemo(() => calcularNotaNecessaria(SEM_P2, { alvos: ['p2'] }), []);

  const media = resultado.mediaArredondada ?? 0;
  const situacao = textoDaSituacao(resultado.situacao, false);
  const anuncio = useValorQuieto(
    `Com ${formatarMedia(notaP2, 1)} na P2, a média fica ${formatarMedia(media, 2)}. ${situacao}.`,
    700,
  );

  return (
    <figure className={estilos.figura} aria-labelledby="legenda-da-demonstracao">
      <div className={estilos.celular}>
        <div className={estilos.tela}>
          <div>
            <p className="sobretitulo">Exemplo · média ponderada, mínima 5</p>
            <p className={estilos.disciplina}>Cálculo I</p>
          </div>

          <div className={estilos.quadro}>
            <div>
              <p className="sobretitulo">Média</p>
              <NumeroQueConta
                valor={media}
                formatar={(v) => formatarMedia(v, 2)}
                className={classes('media-grande', 'marca-texto')}
              />
            </div>
            <EtiquetaDeSituacao situacao={resultado.situacao}>{situacao}</EtiquetaDeSituacao>
          </div>

          <p className="recado">{textoNotaNecessaria(necessaria, 'p2', 'P2')}</p>

          <ul className={estilos.avaliacoes} aria-label="Notas já lançadas">
            {AVALIACOES.filter((a) => a.nota !== null).map((a) => (
              <li key={a.id}>
                <span>
                  <strong>{a.nome}</strong> <span className={estilos.peso}>· peso {formatarNumero(a.peso)}</span>
                </span>
                <strong>{formatarNumero(a.nota ?? 0)}</strong>
              </li>
            ))}
          </ul>

          <div className={estilos.controle}>
            <div className={estilos.linhaDaP2}>
              <span>
                <strong>P2</strong> <span className={estilos.peso}>· peso 3</span>
              </span>
              <strong aria-hidden="true">{formatarMedia(notaP2, 1)}</strong>
            </div>
            <Deslizante
              rotulo="Nota da P2"
              valor={notaP2}
              aoMudar={setNotaP2}
              textoDoValor={(v) => formatarMedia(v, 1)}
            />
          </div>
          <p className="so-leitor" aria-live="polite">
            {anuncio}
          </p>
        </div>
      </div>
      <figcaption id="legenda-da-demonstracao" className={classes('anotacao', estilos.legenda)}>
        arraste a P2 e veja a média mudar
      </figcaption>
    </figure>
  );
}
