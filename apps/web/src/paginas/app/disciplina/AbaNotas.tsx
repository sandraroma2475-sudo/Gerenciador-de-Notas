import type { AvaliacaoDados, ComponenteDados, DisciplinaDados } from '@gerenciador/esquemas';
import { formatarNumero, type ResultadoMedia } from '@gerenciador/motor-notas';
import { Ellipsis, Plus } from 'lucide-react';
import { useState } from 'react';
import { detalhesDaAvaliacao, formatarMedia } from '../../../apresentacao.ts';
import { useMudarDisciplina } from '../../../dados/acoes.ts';
import {
  adicionarAvaliacao,
  adicionarComponente,
  alternarAtiva,
  definirNota,
  devolverComponente,
  editarComponente,
  encontrarAvaliacao,
  removerAvaliacao,
  removerComponente,
  substituirAvaliacao,
} from '../../../dominio/edicao.ts';
import { novoId } from '../../../dominio/ids.ts';
import { Botao, BotaoDeIcone, ItemDeMenu, Menu, SeparadorDeMenu, useAvisos } from '../../../ui/index.ts';
import estilos from './AbaNotas.module.css';
import { CampoDeNota } from './CampoDeNota.tsx';
import { JanelaDeAvaliacao } from './JanelaDeAvaliacao.tsx';
import { JanelaDeParte } from './JanelaDeParte.tsx';

interface PropsLista {
  readonly avaliacoes: readonly AvaliacaoDados[];
  readonly escala: number;
  readonly descartadas: ReadonlySet<string>;
  readonly rotulo: string;
  readonly aoSalvarNota: (id: string, nota: number | null) => Promise<boolean>;
  readonly aoEditar: (avaliacao: AvaliacaoDados) => void;
  readonly aoAlternar: (avaliacao: AvaliacaoDados) => void;
  readonly aoApagar: (avaliacao: AvaliacaoDados) => void;
}

function ListaDeAvaliacoes({
  avaliacoes,
  escala,
  descartadas,
  rotulo,
  aoSalvarNota,
  aoEditar,
  aoAlternar,
  aoApagar,
}: PropsLista) {
  if (avaliacoes.length === 0) {
    return <p className={estilos.vazio}>Nenhuma avaliação ainda.</p>;
  }
  return (
    <ul className={estilos.lista} aria-label={rotulo}>
      {avaliacoes.map((avaliacao) => {
        const fora = avaliacao.ativa === false;
        return (
          <li key={avaliacao.id} className={estilos.linha} data-fora={fora || undefined}>
            <div className={estilos.info}>
              <span className={estilos.nome}>{avaliacao.nome}</span>
              <span className={estilos.detalhes}>{detalhesDaAvaliacao(avaliacao, escala)}</span>
              {fora && <span className={estilos.marcador}>Fora do cálculo</span>}
              {!fora && descartadas.has(avaliacao.id) && (
                <span className={estilos.marcador}>Descartada: está entre as menores</span>
              )}
            </div>
            <CampoDeNota
              avaliacao={avaliacao}
              notaMaxima={avaliacao.notaMaxima ?? escala}
              aoSalvar={(nota) => aoSalvarNota(avaliacao.id, nota)}
            />
            <Menu
              gatilho={
                <BotaoDeIcone rotulo={`Ações de ${avaliacao.nome}`}>
                  <Ellipsis size={20} />
                </BotaoDeIcone>
              }
            >
              <ItemDeMenu abreJanela aoEscolher={() => aoEditar(avaliacao)}>
                Editar
              </ItemDeMenu>
              <ItemDeMenu aoEscolher={() => aoAlternar(avaliacao)}>
                {fora ? 'Voltar para o cálculo' : 'Tirar do cálculo'}
              </ItemDeMenu>
              <SeparadorDeMenu />
              <ItemDeMenu perigo aoEscolher={() => aoApagar(avaliacao)}>
                Apagar
              </ItemDeMenu>
            </Menu>
          </li>
        );
      })}
    </ul>
  );
}

type JanelaAberta =
  | { readonly tipo: 'novaAvaliacao'; readonly parte?: ComponenteDados }
  | { readonly tipo: 'editarAvaliacao'; readonly avaliacao: AvaliacaoDados }
  | { readonly tipo: 'novaParte' }
  | { readonly tipo: 'editarParte'; readonly parte: ComponenteDados }
  | null;

export interface PropsAbaNotas {
  readonly disciplina: DisciplinaDados;
  readonly resultado: ResultadoMedia;
}

/** Avaliações da disciplina (e das partes, na composta), com a nota de cada uma. */
export function AbaNotas({ disciplina, resultado }: PropsAbaNotas) {
  const mudar = useMudarDisciplina(disciplina.id);
  const avisar = useAvisos();
  const [janela, setJanela] = useState<JanelaAberta>(null);
  const { escala } = disciplina.criterio;
  const composta = disciplina.criterio.estrategia.tipo === 'composta';
  const descartadas = new Set(resultado.descartadas);
  const fechar = (aberta: boolean) => {
    if (!aberta) setJanela(null);
  };

  const salvarNota = async (id: string, nota: number | null) => (await mudar((d) => definirNota(d, id, nota))) !== null;

  async function apagarAvaliacao(avaliacao: AvaliacaoDados) {
    const mudanca = await mudar((d) => removerAvaliacao(d, avaliacao.id));
    const posicao = mudanca && encontrarAvaliacao(mudanca.antes, avaliacao.id);
    if (!mudanca || !posicao) return;
    avisar({
      texto: `${avaliacao.nome} apagada.`,
      acao: {
        rotulo: 'Desfazer',
        aoClicar: () =>
          void mudar(
            (d) =>
              adicionarAvaliacao(d, posicao.avaliacao, { componenteId: posicao.componenteId, indice: posicao.indice }),
            mudanca.notasRemovidas,
          ),
      },
    });
  }

  async function apagarParte(parte: ComponenteDados) {
    const mudanca = await mudar((d) => removerComponente(d, parte.id));
    const indice = mudanca?.antes.componentes?.findIndex((c) => c.id === parte.id) ?? -1;
    const antes = mudanca?.antes.componentes?.[indice];
    if (!mudanca || !antes) return;
    avisar({
      texto: `${parte.nome} apagada, com as avaliações dela.`,
      acao: {
        rotulo: 'Desfazer',
        aoClicar: () => void mudar((d) => devolverComponente(d, antes, indice), mudanca.notasRemovidas),
      },
    });
  }

  async function salvarAvaliacao(avaliacao: AvaliacaoDados): Promise<boolean> {
    const parte = janela?.tipo === 'novaAvaliacao' ? janela.parte : undefined;
    const editando = janela?.tipo === 'editarAvaliacao';
    const mudanca = await mudar((d) =>
      editando ? substituirAvaliacao(d, avaliacao) : adicionarAvaliacao(d, avaliacao, { componenteId: parte?.id }),
    );
    if (!mudanca) return false;
    setJanela(null);
    avisar({ texto: editando ? `${avaliacao.nome} salva.` : `${avaliacao.nome} adicionada.` });
    return true;
  }

  async function salvarParte(dados: { readonly nome: string; readonly creditos: number }): Promise<boolean> {
    const parte = janela?.tipo === 'editarParte' ? janela.parte : undefined;
    const mudanca = await mudar((d) =>
      parte
        ? editarComponente(d, parte.id, dados)
        : adicionarComponente(d, { id: novoId(), ...dados, estrategia: { tipo: 'ponderada' }, avaliacoes: [] }),
    );
    if (!mudanca) return false;
    setJanela(null);
    avisar({ texto: parte ? `${dados.nome} salva.` : `${dados.nome} adicionada.` });
    return true;
  }

  const acoes = {
    escala,
    descartadas,
    aoSalvarNota: salvarNota,
    aoEditar: (avaliacao: AvaliacaoDados) => setJanela({ tipo: 'editarAvaliacao', avaliacao }),
    aoAlternar: (avaliacao: AvaliacaoDados) => void mudar((d) => alternarAtiva(d, avaliacao.id)),
    aoApagar: (avaliacao: AvaliacaoDados) => void apagarAvaliacao(avaliacao),
  };

  // Na composta, cada parte tem a sua fórmula (ou não); fora dela, vale a da disciplina.
  const usaVariavel = (() => {
    if (janela?.tipo === 'editarAvaliacao') {
      const posicao = encontrarAvaliacao(disciplina, janela.avaliacao.id);
      const parte = disciplina.componentes?.find((c) => c.id === posicao?.componenteId);
      return (parte?.estrategia.tipo ?? disciplina.criterio.estrategia.tipo) === 'formula';
    }
    if (janela?.tipo === 'novaAvaliacao' && janela.parte) return janela.parte.estrategia.tipo === 'formula';
    return disciplina.criterio.estrategia.tipo === 'formula';
  })();

  return (
    <div className={estilos.aba}>
      {composta ? (
        <>
          {(disciplina.componentes ?? []).map((parte) => {
            const media = resultado.componentes?.find((c) => c.componenteId === parte.id)?.media ?? null;
            const idTitulo = `parte-${parte.id}`;
            return (
              <section key={parte.id} aria-labelledby={idTitulo} className={estilos.secao}>
                <div className={estilos.cabecalho}>
                  <div>
                    <h2 id={idTitulo} className={estilos.titulo}>
                      {parte.nome}
                    </h2>
                    <p className={estilos.detalhes}>
                      {formatarNumero(parte.creditos)} {parte.creditos === 1 ? 'crédito' : 'créditos'} ·{' '}
                      {media === null ? 'sem média ainda' : `média ${formatarMedia(media, 2)}`}
                    </p>
                  </div>
                  <Menu
                    gatilho={
                      <BotaoDeIcone rotulo={`Ações de ${parte.nome}`}>
                        <Ellipsis size={20} />
                      </BotaoDeIcone>
                    }
                  >
                    <ItemDeMenu abreJanela aoEscolher={() => setJanela({ tipo: 'novaAvaliacao', parte })}>
                      Adicionar avaliação
                    </ItemDeMenu>
                    <ItemDeMenu abreJanela aoEscolher={() => setJanela({ tipo: 'editarParte', parte })}>
                      Editar parte
                    </ItemDeMenu>
                    <SeparadorDeMenu />
                    <ItemDeMenu perigo aoEscolher={() => void apagarParte(parte)}>
                      Apagar parte
                    </ItemDeMenu>
                  </Menu>
                </div>
                <ListaDeAvaliacoes avaliacoes={parte.avaliacoes} rotulo={`Avaliações de ${parte.nome}`} {...acoes} />
                <div>
                  <Botao
                    variante="secundario"
                    icone={<Plus size={18} />}
                    onClick={() => setJanela({ tipo: 'novaAvaliacao', parte })}
                  >
                    Adicionar avaliação em {parte.nome}
                  </Botao>
                </div>
              </section>
            );
          })}
          {(disciplina.componentes ?? []).length === 0 && (
            <p className={estilos.vazio}>
              Esta disciplina é calculada por partes, mas ainda não tem nenhuma. Adicione as partes (ex.: Cálculo,
              Física) com os créditos de cada uma.
            </p>
          )}
          <div>
            <Botao variante="contorno" icone={<Plus size={18} />} onClick={() => setJanela({ tipo: 'novaParte' })}>
              Adicionar parte
            </Botao>
          </div>
          <section aria-labelledby="avaliacoes-gerais" className={estilos.secao}>
            <div>
              <h2 id="avaliacoes-gerais" className={estilos.titulo}>
                Avaliações gerais
              </h2>
              <p className={estilos.detalhes}>Provas integradoras e outras avaliações da disciplina toda.</p>
            </div>
            <ListaDeAvaliacoes avaliacoes={disciplina.avaliacoes} rotulo="Avaliações gerais" {...acoes} />
            <div>
              <Botao
                variante="secundario"
                icone={<Plus size={18} />}
                onClick={() => setJanela({ tipo: 'novaAvaliacao' })}
              >
                Adicionar avaliação geral
              </Botao>
            </div>
          </section>
        </>
      ) : (
        <>
          <ListaDeAvaliacoes avaliacoes={disciplina.avaliacoes} rotulo="Avaliações" {...acoes} />
          <div>
            <Botao variante="contorno" icone={<Plus size={18} />} onClick={() => setJanela({ tipo: 'novaAvaliacao' })}>
              Adicionar avaliação
            </Botao>
          </div>
        </>
      )}

      <JanelaDeAvaliacao
        aberta={janela?.tipo === 'novaAvaliacao' || janela?.tipo === 'editarAvaliacao'}
        aoMudar={fechar}
        disciplina={disciplina}
        avaliacao={janela?.tipo === 'editarAvaliacao' ? janela.avaliacao : undefined}
        onde={janela?.tipo === 'novaAvaliacao' ? janela.parte?.nome : undefined}
        usaVariavel={usaVariavel}
        aoSalvar={salvarAvaliacao}
      />
      <JanelaDeParte
        aberta={janela?.tipo === 'novaParte' || janela?.tipo === 'editarParte'}
        aoMudar={fechar}
        parte={janela?.tipo === 'editarParte' ? janela.parte : undefined}
        aoSalvar={salvarParte}
      />
    </div>
  );
}
