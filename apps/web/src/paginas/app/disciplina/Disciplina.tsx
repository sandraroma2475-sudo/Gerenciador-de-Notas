import type { DisciplinaDados } from '@gerenciador/esquemas';
import { formatarNumero } from '@gerenciador/motor-notas';
import { getRouteApi, Link, useBlocker, useNavigate } from '@tanstack/react-router';
import { ArrowLeft, Ellipsis } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import {
  formatarMedia,
  textoDaSituacao,
  textoDasSemNota,
  textoDoMotivo,
  textoDosCreditos,
} from '../../../apresentacao.ts';
import { useDisciplina, usePeriodos } from '../../../dados/consultas.ts';
import { useDados } from '../../../dados/contexto.tsx';
import { textoDoErroAoSalvar } from '../../../dados/erros.ts';
import { apagarDisciplina, restaurar } from '../../../dados/repositorio.ts';
import { todasAsAvaliacoes } from '../../../dominio/edicao.ts';
import { resumirDisciplina } from '../../../dominio/resumo.ts';
import { rotuloDoPeriodo } from '../../../dominio/semestres.ts';
import {
  Abas,
  BotaoDeIcone,
  Carregando,
  Cartao,
  EtiquetaDeSituacao,
  ItemDeMenu,
  JanelaDeConfirmacao,
  Menu,
  NumeroQueConta,
  SeparadorDeMenu,
  useAvisos,
} from '../../../ui/index.ts';
import { useTitulo } from '../../../utilidades/titulo.ts';
import { JanelaDeDisciplina } from '../componentes/JanelaDeDisciplina.tsx';
import { AbaCalculo } from './AbaCalculo.tsx';
import { AbaCriterio } from './AbaCriterio.tsx';
import { AbaNotas } from './AbaNotas.tsx';
import { type AbaDaDisciplina, lerAba } from './abas.ts';
import estilos from './Disciplina.module.css';

const rota = getRouteApi('/app/disciplinas/$disciplinaId');

/** Página de uma disciplina: média, notas, critério e o passo a passo do cálculo. */
export function Disciplina() {
  const { disciplinaId } = rota.useParams();
  const { aba = 'notas' } = rota.useSearch();
  const navegarNaRota = rota.useNavigate();
  const navegar = useNavigate();
  const { banco } = useDados();
  const avisar = useAvisos();
  const disciplina = useDisciplina(disciplinaId);
  const periodos = usePeriodos();
  const [janela, setJanela] = useState<'editar' | 'apagar' | null>(null);
  const [criterioSujo, setCriterioSujo] = useState(false);
  // Lido na hora de sair da página (o estado só muda no próximo desenho).
  const sujo = useRef(false);
  const marcarSujo = useCallback((valor: boolean) => {
    sujo.current = valor;
    setCriterioSujo(valor);
  }, []);
  useTitulo(disciplina ? disciplina.nome : disciplina === null ? 'Disciplina não encontrada' : 'Disciplina');

  // Sair da página com o critério sem salvar pede confirmação (trocar de aba, não).
  const bloqueio = useBlocker({
    shouldBlockFn: ({ current, next }) => sujo.current && current.pathname !== next.pathname,
    enableBeforeUnload: criterioSujo,
    withResolver: true,
  });

  const escolherAba = (valor: string) => {
    const nova: AbaDaDisciplina = lerAba(valor) ?? 'notas';
    void navegarNaRota({ search: nova === 'notas' ? {} : { aba: nova }, replace: true });
  };

  const periodo = disciplina ? periodos?.find((p) => p.id === disciplina.periodoId) : undefined;
  const titulo = disciplina?.nome ?? (disciplina === null ? 'Disciplina não encontrada' : 'Disciplina');

  async function apagar() {
    if (!disciplina) return;
    setJanela(null);
    try {
      const lixeira = await apagarDisciplina(banco, disciplina.id);
      marcarSujo(false); // o rascunho do critério foi junto com a disciplina
      await navegar({ to: '/app', search: { semestre: disciplina.periodoId } });
      avisar({
        texto: `${disciplina.nome} apagada.`,
        acao: { rotulo: 'Desfazer', aoClicar: () => void restaurar(banco, lixeira) },
      });
    } catch (erro) {
      avisar({ texto: textoDoErroAoSalvar(erro) });
    }
  }

  // O título fica sempre no mesmo lugar, para o foco da troca de página não se perder enquanto carrega.
  return (
    <>
      <Link to="/app" search={periodo ? { semestre: periodo.id } : {}} className={estilos.voltar}>
        <ArrowLeft size={18} aria-hidden="true" />
        {periodo ? rotuloDoPeriodo(periodo) : 'Seu semestre'}
      </Link>
      <div className={estilos.cabecalho}>
        <div className={estilos.titulos}>
          <h1 className={estilos.titulo}>{titulo}</h1>
          {disciplina && (
            <p className={estilos.detalhes}>
              {[disciplina.codigo, textoDosCreditos(disciplina.creditos)].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>
        {disciplina && (
          <Menu
            gatilho={
              <BotaoDeIcone rotulo={`Ações de ${disciplina.nome}`}>
                <Ellipsis size={22} />
              </BotaoDeIcone>
            }
          >
            <ItemDeMenu abreJanela aoEscolher={() => setJanela('editar')}>
              Editar nome, código e créditos
            </ItemDeMenu>
            <SeparadorDeMenu />
            <ItemDeMenu perigo abreJanela aoEscolher={() => setJanela('apagar')}>
              Apagar disciplina
            </ItemDeMenu>
          </Menu>
        )}
      </div>

      {disciplina === undefined || periodos === undefined ? (
        <Carregando />
      ) : disciplina === null ? (
        <p>
          Ela pode ter sido apagada.{' '}
          <Link to="/app/disciplinas" className="link">
            Ver todas as disciplinas
          </Link>
        </p>
      ) : (
        <>
          <Resumo disciplina={disciplina} />
          <Abas
            rotulo="Seções da disciplina"
            valor={aba}
            aoMudar={escolherAba}
            manterMontadas
            abas={[
              {
                valor: 'notas',
                rotulo: 'Notas',
                conteudo: <AbaNotas disciplina={disciplina} resultado={resumirDisciplina(disciplina).resultado} />,
              },
              {
                valor: 'criterio',
                rotulo: 'Critério',
                marca: criterioSujo ? 'não salvo' : undefined,
                conteudo: <AbaCriterio disciplina={disciplina} aoMudarSujo={marcarSujo} />,
              },
              {
                valor: 'calculo',
                rotulo: 'Como calculamos',
                conteudo: <AbaCalculo disciplina={disciplina} aoAbrirCriterio={() => escolherAba('criterio')} />,
              },
            ]}
          />
          <JanelaDeDisciplina
            aberta={janela === 'editar'}
            aoMudar={(aberta) => setJanela(aberta ? 'editar' : null)}
            periodos={periodos}
            disciplina={disciplina}
          />
          <JanelaDeConfirmacao
            aberta={janela === 'apagar'}
            aoMudar={(aberta) => setJanela(aberta ? 'apagar' : null)}
            titulo={`Apagar ${disciplina.nome}?`}
            descricao="As avaliações e notas dela também serão apagadas. Dá para desfazer logo depois."
            rotuloConfirmar="Apagar disciplina"
            perigo
            aoConfirmar={() => void apagar()}
          />
        </>
      )}

      <JanelaDeConfirmacao
        aberta={bloqueio.status === 'blocked'}
        aoMudar={(aberta) => {
          if (!aberta) bloqueio.reset?.();
        }}
        titulo="Sair sem salvar o critério?"
        descricao="As mudanças no critério desta disciplina ainda não foram salvas."
        rotuloConfirmar="Sair sem salvar"
        perigo
        aoConfirmar={() => bloqueio.proceed?.()}
      />
    </>
  );
}

function Resumo({ disciplina }: { readonly disciplina: DisciplinaDados }) {
  const { resultado, semNota } = resumirDisciplina(disciplina);
  const { criterio } = disciplina;
  const media = resultado.mediaArredondada;
  const total = todasAsAvaliacoes(disciplina).filter((a) => a.ativa !== false).length;
  return (
    <Cartao elemento="section" aria-labelledby="titulo-resumo" className={estilos.resumo}>
      <div className={estilos.linhaDoResumo}>
        <div>
          <h2 id="titulo-resumo" className="sobretitulo">
            {semNota > 0 ? 'Média até aqui' : 'Média'}
          </h2>
          {media === null ? (
            <p className={estilos.semMedia} aria-hidden="true">
              –
            </p>
          ) : (
            <NumeroQueConta
              valor={media}
              formatar={(valor) => formatarMedia(valor, criterio.casasDecimais)}
              className="media-grande"
            />
          )}
        </div>
        <EtiquetaDeSituacao situacao={resultado.situacao}>
          {textoDaSituacao(resultado.situacao, semNota > 0)}
        </EtiquetaDeSituacao>
      </div>
      <p className={estilos.explicacao}>
        {media === null
          ? textoDoMotivo(resultado.motivo, resultado.erroFormula?.mensagem)
          : `${textoDasSemNota(semNota, total)} · mínima ${formatarNumero(criterio.notaMinima)}`}
      </p>
    </Cartao>
  );
}
