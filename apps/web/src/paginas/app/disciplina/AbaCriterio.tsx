import type { DisciplinaDados } from '@gerenciador/esquemas';
import { calcularMedia } from '@gerenciador/motor-notas';
import { useEffect, useId, useRef, useState } from 'react';
import { formatarMedia, textoDaSituacao, textoDoMotivo } from '../../../apresentacao.ts';
import { useMudarDisciplina } from '../../../dados/acoes.ts';
import {
  aplicarCriterio,
  type Estrategia,
  type EstrategiaSimples,
  problemasDoCriterio,
  type RascunhoDeCriterio,
  rascunhoAlterado,
  rascunhoDe,
  type TipoDeEstrategia,
  type TipoSimples,
  todasAsAvaliacoes,
  trocarTipoDeEstrategia,
} from '../../../dominio/edicao.ts';
import { avaliacoesSemNota } from '../../../dominio/resumo.ts';
import { Botao, Cartao, EtiquetaDeSituacao, GrupoDeOpcoes, type Opcao, Selecao, useAvisos } from '../../../ui/index.ts';
import { CampoNumerico } from '../componentes/CampoNumerico.tsx';
import estilos from './AbaCriterio.module.css';
import { EditorDeEstrategia } from './EditorDeEstrategia.tsx';

const ESTRATEGIAS: readonly Opcao<TipoDeEstrategia>[] = [
  {
    valor: 'ponderada',
    rotulo: 'Média ponderada',
    descricao: 'Cada nota entra com o seu peso, já convertida para a escala da disciplina.',
  },
  {
    valor: 'porTipo',
    rotulo: 'Por tipo',
    descricao: 'Primeiro a média de cada tipo (provas, listas…), depois a média entre os tipos.',
  },
  { valor: 'formula', rotulo: 'Fórmula', descricao: 'Você escreve a conta, com condições como se(P >= 5; …).' },
  {
    valor: 'composta',
    rotulo: 'Com partes',
    descricao: 'Partes com créditos próprios (como uma anual integrada) e avaliações gerais.',
  },
];

const ESTRATEGIAS_DAS_PARTES = ESTRATEGIAS.filter((opcao): opcao is Opcao<TipoSimples> => opcao.valor !== 'composta');

export interface PropsAbaCriterio {
  readonly disciplina: DisciplinaDados;
  /** Avisa a página quando há mudanças não salvas (para a aba e a saída da página). */
  readonly aoMudarSujo: (sujo: boolean) => void;
}

/**
 * Critério da disciplina como rascunho: dá para mexer, ver a média mudar e só
 * então salvar (ou desfazer). O rascunho guarda só o critério; avaliações e
 * notas continuam vindo do que está salvo.
 */
export function AbaCriterio({ disciplina, aoMudarSujo }: PropsAbaCriterio) {
  const mudar = useMudarDisciplina(disciplina.id);
  const avisar = useAvisos();
  const idPrevia = useId();
  const [rascunho, setRascunho] = useState<RascunhoDeCriterio>(() => rascunhoDe(disciplina));
  const [salvando, setSalvando] = useState(false);
  const anteriores = useRef<Partial<Record<TipoDeEstrategia, Estrategia>>>({});
  const salvaAntes = useRef(disciplina);

  // Sem mudanças pendentes, o rascunho acompanha o que está salvo (ex.: uma parte nova).
  useEffect(() => {
    const anterior = salvaAntes.current;
    salvaAntes.current = disciplina;
    setRascunho((atual) => (rascunhoAlterado(anterior, atual) ? atual : rascunhoDe(disciplina)));
  }, [disciplina]);

  const alterado = rascunhoAlterado(disciplina, rascunho);
  useEffect(() => {
    aoMudarSujo(alterado);
  }, [alterado, aoMudarSujo]);
  useEffect(() => () => aoMudarSujo(false), [aoMudarSujo]);

  const { criterio } = rascunho;
  const { estrategia } = criterio;
  const composta = estrategia.tipo === 'composta' ? estrategia : null;
  const simples = estrategia.tipo === 'composta' ? null : estrategia;
  const eraComposta = disciplina.criterio.estrategia.tipo === 'composta';
  const seraComposta = composta !== null;
  // Ao sair da composta, todas as avaliações vão para a lista geral.
  const avaliacoesGerais = eraComposta && !seraComposta ? todasAsAvaliacoes(disciplina) : disciplina.avaliacoes;
  const problemas = problemasDoCriterio(disciplina, rascunho);
  const previa = aplicarCriterio(disciplina, rascunho);
  const resultado = calcularMedia(previa, { detalhar: false });

  const mudarCriterio = (mudanca: Partial<RascunhoDeCriterio['criterio']>) =>
    setRascunho({ ...rascunho, criterio: { ...criterio, ...mudanca } });

  function trocarTipo(tipo: TipoDeEstrategia) {
    anteriores.current[estrategia.tipo] = estrategia;
    mudarCriterio({ estrategia: trocarTipoDeEstrategia(estrategia, tipo, avaliacoesGerais, anteriores.current) });
  }

  function mudarParte(id: string, estrategia: EstrategiaSimples) {
    setRascunho({ ...rascunho, estrategiasDasPartes: { ...rascunho.estrategiasDasPartes, [id]: estrategia } });
  }

  async function salvar() {
    setSalvando(true);
    const mudanca = await mudar((d) => aplicarCriterio(d, rascunho));
    setSalvando(false);
    if (!mudanca) return;
    anteriores.current = {};
    avisar({
      texto:
        eraComposta && !seraComposta
          ? 'Critério salvo. As avaliações das partes foram para a lista geral.'
          : 'Critério salvo.',
    });
  }

  const media = resultado.mediaArredondada;
  const faltaNota = avaliacoesSemNota(previa) > 0;

  return (
    <div className={estilos.aba}>
      <section aria-labelledby="titulo-escala" className={estilos.secao}>
        <h2 id="titulo-escala" className={estilos.titulo}>
          Escala e aprovação
        </h2>
        <div className={estilos.par}>
          <CampoNumerico
            rotulo="Escala"
            dica="Até quanto vai a média. Quase sempre 10."
            valor={criterio.escala}
            min={1}
            max={1000}
            aoMudar={(escala) => mudarCriterio({ escala })}
          />
          <CampoNumerico
            rotulo="Nota mínima"
            dica="Para aprovar. Na graduação da USP, em geral, 5."
            valor={criterio.notaMinima}
            min={0}
            max={1000}
            aoMudar={(notaMinima) => mudarCriterio({ notaMinima })}
          />
        </div>
        <Selecao
          rotulo="Casas decimais da média"
          dica="A situação usa a média arredondada com essas casas."
          value={criterio.casasDecimais}
          onChange={(evento) => mudarCriterio({ casasDecimais: Number(evento.target.value) })}
        >
          {[0, 1, 2, 3, 4].map((casas) => (
            <option key={casas} value={casas}>
              {casas === 0 ? 'Nenhuma (inteiro)' : casas === 1 ? '1 casa' : `${casas} casas`}
            </option>
          ))}
        </Selecao>
      </section>

      <section aria-labelledby="titulo-calculo" className={estilos.secao}>
        <h2 id="titulo-calculo" className={estilos.titulo}>
          Como a média é calculada
        </h2>
        <GrupoDeOpcoes
          rotulo="Jeito de calcular"
          rotuloOculto
          aparencia="cartoes"
          opcoes={ESTRATEGIAS}
          valor={estrategia.tipo}
          aoMudar={trocarTipo}
        />

        {eraComposta && !seraComposta && (
          <p className={estilos.recado}>
            Ao salvar, as partes deixam de existir e as avaliações delas vão para a lista geral (com as notas).
          </p>
        )}
        {!eraComposta && seraComposta && (
          <p className={estilos.recado}>
            Ao salvar, as avaliações atuais viram avaliações gerais. Depois, crie as partes na aba Notas.
          </p>
        )}

        {composta ? (
          <>
            <div className={estilos.par}>
              <CampoNumerico
                rotulo="Peso das partes"
                valor={composta.pesoComponentes}
                aoMudar={(pesoComponentes) => mudarCriterio({ estrategia: { ...composta, pesoComponentes } })}
              />
              <CampoNumerico
                rotulo="Peso das avaliações gerais"
                valor={composta.pesoGerais}
                aoMudar={(pesoGerais) => mudarCriterio({ estrategia: { ...composta, pesoGerais } })}
              />
            </div>
            <p className={estilos.ajuda}>
              As partes se juntam pelos créditos de cada uma; as avaliações gerais, pelos pesos delas.
            </p>
            {eraComposta &&
              (disciplina.componentes ?? []).map((parte) => {
                const daParte = rascunho.estrategiasDasPartes[parte.id] ?? parte.estrategia;
                return (
                  <section key={parte.id} aria-labelledby={`criterio-${parte.id}`} className={estilos.parte}>
                    <h3 id={`criterio-${parte.id}`} className={estilos.subtitulo}>
                      {parte.nome}
                    </h3>
                    <GrupoDeOpcoes
                      rotulo={`Jeito de calcular ${parte.nome}`}
                      rotuloOculto
                      opcoes={ESTRATEGIAS_DAS_PARTES}
                      valor={daParte.tipo}
                      aoMudar={(tipo) => mudarParte(parte.id, trocarTipoDeEstrategia(daParte, tipo, parte.avaliacoes))}
                    />
                    <EditorDeEstrategia
                      estrategia={daParte}
                      avaliacoes={parte.avaliacoes}
                      aoMudar={(nova) => mudarParte(parte.id, nova)}
                    />
                  </section>
                );
              })}
          </>
        ) : (
          simples && (
            <EditorDeEstrategia
              estrategia={simples}
              avaliacoes={avaliacoesGerais}
              aoMudar={(nova) => mudarCriterio({ estrategia: nova })}
            />
          )
        )}
      </section>

      <Cartao elemento="section" aria-labelledby={idPrevia} className={estilos.previa}>
        <h2 id={idPrevia} className="sobretitulo">
          {alterado ? 'Com este critério, a média fica' : 'Média com o critério salvo'}
        </h2>
        {media === null ? (
          <p className={estilos.semMedia}>{textoDoMotivo(resultado.motivo, resultado.erroFormula?.mensagem)}</p>
        ) : (
          <div className={estilos.linhaDaPrevia}>
            <span className={estilos.mediaPrevia}>{formatarMedia(media, criterio.casasDecimais)}</span>
            <EtiquetaDeSituacao situacao={resultado.situacao}>
              {textoDaSituacao(resultado.situacao, faltaNota)}
            </EtiquetaDeSituacao>
          </div>
        )}
      </Cartao>

      {alterado && (
        <div className={estilos.barra}>
          {problemas.length > 0 ? (
            <ul className={estilos.problemas}>
              {problemas.map((problema) => (
                <li key={problema}>{problema}</li>
              ))}
            </ul>
          ) : (
            <p className={estilos.pendente}>Mudanças ainda não salvas.</p>
          )}
          <div className={estilos.botoes}>
            <Botao variante="contorno" tamanho="compacto" onClick={() => setRascunho(rascunhoDe(disciplina))}>
              Desfazer<span className="so-leitor"> mudanças</span>
            </Botao>
            <Botao
              tamanho="compacto"
              onClick={() => void salvar()}
              disabled={problemas.length > 0}
              carregando={salvando}
              textoCarregando="Salvando…"
            >
              Salvar critério
            </Botao>
          </div>
        </div>
      )}
    </div>
  );
}
