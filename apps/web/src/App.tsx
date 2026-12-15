import {
  type Avaliacao,
  type Criterio,
  calcularMedia,
  calcularNotaNecessaria,
  type DisciplinaCalculo,
  descreverPasso,
  formatarNumero,
} from '@gerenciador/motor-notas';
import { useId, useMemo, useState } from 'react';
import { formatarMedia, lerNotaDigitada, textoDaSituacao, textoNotaNecessaria } from './apresentacao.ts';
import './App.css';

const CRITERIO_EXEMPLO: Criterio = {
  escala: 10,
  notaMinima: 5,
  casasDecimais: 2,
  estrategia: { tipo: 'ponderada' },
};

const AVALIACOES_EXEMPLO: readonly Avaliacao[] = [
  { id: 'p1', nome: 'P1', tipo: 'Prova', nota: 4.5, peso: 3 },
  { id: 'p2', nome: 'P2', tipo: 'Prova', nota: null, peso: 3 },
  { id: 'l1', nome: 'Lista 1', tipo: 'Atividade', nota: 9, peso: 1 },
  { id: 'l2', nome: 'Lista 2', tipo: 'Atividade', nota: 6, peso: 1 },
];

/** Logo: uma folha de caderno com margem e um visto. */
function Logo() {
  return (
    <svg className="logo" viewBox="0 0 48 48" width="36" height="36" aria-hidden="true" focusable="false">
      <rect x="5" y="5" width="38" height="38" rx="6" fill="var(--superficie)" stroke="var(--tinta)" strokeWidth="3" />
      <line x1="14" y1="5" x2="14" y2="43" stroke="var(--caneta)" strokeWidth="2" />
      <path
        d="M20 25 l6 6 l12 -13"
        fill="none"
        stroke="var(--tinta)"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Página provisória da Fase 0, já com a identidade "Caderno" (ADR 0013): prova
 * que o app usa o motor de notas. As telas de verdade chegam na Fase 1.
 */
export function App() {
  const [textoP2, setTextoP2] = useState('');
  const idCampo = useId();
  const idErro = useId();

  const p2 = lerNotaDigitada(textoP2, CRITERIO_EXEMPLO.escala);
  const notaP2 = p2.tipo === 'valida' ? p2.nota : null;

  const disciplina = useMemo<DisciplinaCalculo>(
    () => ({
      criterio: CRITERIO_EXEMPLO,
      avaliacoes: AVALIACOES_EXEMPLO.map((a) => (a.id === 'p2' ? { ...a, nota: notaP2 } : a)),
    }),
    [notaP2],
  );

  const resultado = calcularMedia(disciplina);
  const necessaria = calcularNotaNecessaria(disciplina, { alvos: ['p2'] });
  const faltaNota = resultado.semNota.length > 0;
  const media =
    resultado.mediaArredondada === null
      ? '—'
      : formatarMedia(resultado.mediaArredondada, CRITERIO_EXEMPLO.casasDecimais);
  const situacao = textoDaSituacao(resultado.situacao, faltaNota);

  return (
    <div className="pagina">
      <header className="topo">
        <span className="nome-do-site">
          <Logo />
          <span>Gerenciador Acadêmico</span>
        </span>
        <span className="anotacao">versão em construção</span>
      </header>

      <main className="conteudo">
        <section className="abertura" aria-labelledby="titulo">
          <p className="anotacao entra">feito por estudante da USP, para quem está chegando</p>
          <h1 id="titulo" className="titulo-principal entra" style={{ animationDelay: '80ms' }}>
            Sua média, <span className="grifar">sem calculadora</span>.
          </h1>
          <p className="chamada entra" style={{ animationDelay: '160ms' }}>
            Prévia da Fase 0: o motor de notas já funciona no exemplo abaixo. Mude a P2 e veja a conta.
          </p>
        </section>

        <section className="cartao exemplo entra" style={{ animationDelay: '240ms' }} aria-labelledby="titulo-exemplo">
          <div>
            <p className="sobretitulo">Exemplo · média ponderada, mínima 5</p>
            <h2 id="titulo-exemplo">Disciplina de exemplo</h2>
          </div>

          <div className="quadro-media">
            <div>
              <p className="sobretitulo">Média até agora</p>
              <p className="media-grande" aria-hidden="true">
                <span key={media} className="marca-texto reescreve">
                  {media}
                </span>
              </p>
            </div>
            <span className="situacao" data-situacao={resultado.situacao} aria-hidden="true">
              {situacao}
            </span>
          </div>
          <p className="so-leitor" aria-live="polite">
            Média {media}. {situacao}.
          </p>

          <p className="recado">{textoNotaNecessaria(necessaria, 'p2', 'P2')}</p>

          <ul className="avaliacoes">
            {AVALIACOES_EXEMPLO.map((avaliacao) => (
              <li key={avaliacao.id} className="avaliacao">
                <span>
                  <strong>{avaliacao.nome}</strong>{' '}
                  <span className="peso">· peso {formatarNumero(avaliacao.peso)}</span>
                </span>
                {avaliacao.id === 'p2' ? (
                  <span className="campo-nota">
                    <label className="so-leitor" htmlFor={idCampo}>
                      Nota da P2 (simulação)
                    </label>
                    <input
                      id={idCampo}
                      className="campo"
                      inputMode="decimal"
                      autoComplete="off"
                      value={textoP2}
                      onChange={(evento) => setTextoP2(evento.target.value)}
                      placeholder="simule"
                      aria-invalid={p2.tipo === 'invalida'}
                      aria-describedby={p2.tipo === 'invalida' ? idErro : undefined}
                    />
                  </span>
                ) : (
                  <strong>{avaliacao.nota === null ? 'sem nota' : formatarNumero(avaliacao.nota)}</strong>
                )}
              </li>
            ))}
          </ul>
          {p2.tipo === 'invalida' && (
            <p id={idErro} className="erro-campo">
              {p2.mensagem}
            </p>
          )}

          <div className="acoes">
            <button
              type="button"
              className="botao botao-secundario"
              onClick={() => setTextoP2('')}
              disabled={textoP2 === ''}
            >
              Limpar a simulação
            </button>
          </div>

          <details className="detalhes">
            <summary>Como a média foi calculada</summary>
            <ol>
              {resultado.passos.map((passo, i) => (
                // A lista é recalculada inteira a cada mudança; o índice basta como chave.
                // biome-ignore lint/suspicious/noArrayIndexKey: passos não têm id e não são reordenados
                <li key={i}>{descreverPasso(passo)}</li>
              ))}
            </ol>
          </details>
        </section>
      </main>

      <footer className="rodape">
        <p>Feito por estudante da USP. Não é um site oficial da Universidade de São Paulo.</p>
        <a className="link" href="https://github.com/sandraroma2475-sudo/Gerenciador-de-Notas">
          Código aberto no GitHub
        </a>
      </footer>
    </div>
  );
}
