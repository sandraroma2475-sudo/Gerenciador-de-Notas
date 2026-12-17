import type { DisciplinaDados, PeriodoDados } from '@gerenciador/esquemas';
import { Ellipsis, Plus } from 'lucide-react';
import { useState } from 'react';
import { formatarMedia } from '../../apresentacao.ts';
import { useDisciplinas, usePeriodos } from '../../dados/consultas.ts';
import { useDados } from '../../dados/contexto.tsx';
import { textoDoErroAoSalvar } from '../../dados/erros.ts';
import { apagarPeriodo, restaurar } from '../../dados/repositorio.ts';
import { ponderadaDe } from '../../dominio/resumo.ts';
import { compararPeriodos, rotuloDoPeriodo } from '../../dominio/semestres.ts';
import {
  Botao,
  BotaoDeIcone,
  Carregando,
  EstadoVazio,
  ItemDeMenu,
  JanelaDeConfirmacao,
  Menu,
  SeparadorDeMenu,
  useAvisos,
} from '../../ui/index.ts';
import { useTitulo } from '../../utilidades/titulo.ts';
import { JanelaDeDisciplina } from './componentes/JanelaDeDisciplina.tsx';
import { JanelaDeSemestre } from './componentes/JanelaDeSemestre.tsx';
import { ListaDeDisciplinas } from './componentes/ListaDeDisciplinas.tsx';
import estilos from './Disciplinas.module.css';

interface PropsSecao {
  readonly periodo: PeriodoDados;
  readonly disciplinas: readonly DisciplinaDados[];
  readonly aoNovaDisciplina: () => void;
  readonly aoEditar: () => void;
  readonly aoApagar: () => void;
}

function SecaoDoSemestre({ periodo, disciplinas, aoNovaDisciplina, aoEditar, aoApagar }: PropsSecao) {
  const rotulo = rotuloDoPeriodo(periodo);
  const idTitulo = `semestre-${periodo.id}`;
  const { media } = ponderadaDe(disciplinas);
  return (
    <section aria-labelledby={idTitulo} className={estilos.semestre}>
      <div className={estilos.cabecalho}>
        <div className={estilos.titulos}>
          <h2 id={idTitulo}>{rotulo}</h2>
          <p className={estilos.resumo}>
            {periodo.planejado ? 'Planejado · ' : ''}
            {disciplinas.length === 1 ? '1 disciplina' : `${disciplinas.length} disciplinas`}
            {media === null ? '' : ` · média ${formatarMedia(media, 2)}`}
          </p>
        </div>
        <Menu
          gatilho={
            <BotaoDeIcone rotulo={`Ações de ${rotulo}`}>
              <Ellipsis size={22} />
            </BotaoDeIcone>
          }
        >
          <ItemDeMenu abreJanela aoEscolher={aoNovaDisciplina}>
            Adicionar disciplina
          </ItemDeMenu>
          <ItemDeMenu abreJanela aoEscolher={aoEditar}>
            Editar semestre
          </ItemDeMenu>
          <SeparadorDeMenu />
          <ItemDeMenu perigo abreJanela aoEscolher={aoApagar}>
            Apagar semestre
          </ItemDeMenu>
        </Menu>
      </div>
      {disciplinas.length === 0 ? (
        <p className={estilos.vazio}>Nenhuma disciplina neste semestre ainda.</p>
      ) : (
        <ListaDeDisciplinas disciplinas={disciplinas} />
      )}
      <div>
        <Botao variante="secundario" icone={<Plus size={18} />} onClick={aoNovaDisciplina}>
          Adicionar disciplina
        </Botao>
      </div>
    </section>
  );
}

type Janela =
  | { readonly tipo: 'semestre'; readonly periodo?: PeriodoDados }
  | { readonly tipo: 'disciplina'; readonly periodoId: string }
  | { readonly tipo: 'apagar'; readonly periodo: PeriodoDados }
  | null;

/** Todos os semestres, do mais recente ao mais antigo, com as disciplinas de cada um. */
export function Disciplinas() {
  useTitulo('Disciplinas');
  const { banco } = useDados();
  const avisar = useAvisos();
  const periodos = usePeriodos();
  const disciplinas = useDisciplinas();
  const [janela, setJanela] = useState<Janela>(null);
  const fechar = (aberta: boolean) => {
    if (!aberta) setJanela(null);
  };

  // O título fica sempre no mesmo lugar (carregando ou não), para o foco da troca de página não se perder.
  const topo = (
    <div className={estilos.topo}>
      <h1>Disciplinas</h1>
      {periodos && (
        <Botao icone={<Plus size={20} />} onClick={() => setJanela({ tipo: 'semestre' })}>
          Novo semestre
        </Botao>
      )}
    </div>
  );

  if (periodos === undefined || disciplinas === undefined) {
    return (
      <>
        {topo}
        <Carregando />
      </>
    );
  }

  const ordenados = [...periodos].sort(compararPeriodos).reverse();
  const doPeriodo = (id: string) => disciplinas.filter((d) => d.periodoId === id);

  async function apagar(periodo: PeriodoDados) {
    setJanela(null);
    try {
      const lixeira = await apagarPeriodo(banco, periodo.id);
      avisar({
        texto: `${rotuloDoPeriodo(periodo)} apagado.`,
        acao: { rotulo: 'Desfazer', aoClicar: () => void restaurar(banco, lixeira) },
      });
    } catch (erro) {
      avisar({ texto: textoDoErroAoSalvar(erro) });
    }
  }

  const apagando = janela?.tipo === 'apagar' ? janela.periodo : undefined;
  const quantasNoApagado = apagando ? doPeriodo(apagando.id).length : 0;

  return (
    <>
      {topo}

      {ordenados.length === 0 ? (
        <EstadoVazio
          titulo="Nenhum semestre ainda"
          texto="Crie um semestre para começar a cadastrar as disciplinas dele."
        />
      ) : (
        ordenados.map((periodo) => (
          <SecaoDoSemestre
            key={periodo.id}
            periodo={periodo}
            disciplinas={doPeriodo(periodo.id)}
            aoNovaDisciplina={() => setJanela({ tipo: 'disciplina', periodoId: periodo.id })}
            aoEditar={() => setJanela({ tipo: 'semestre', periodo })}
            aoApagar={() => setJanela({ tipo: 'apagar', periodo })}
          />
        ))
      )}

      <JanelaDeSemestre
        aberta={janela?.tipo === 'semestre'}
        aoMudar={fechar}
        periodos={periodos}
        periodo={janela?.tipo === 'semestre' ? janela.periodo : undefined}
      />
      <JanelaDeDisciplina
        aberta={janela?.tipo === 'disciplina'}
        aoMudar={fechar}
        periodos={periodos}
        periodoInicialId={janela?.tipo === 'disciplina' ? janela.periodoId : undefined}
      />
      <JanelaDeConfirmacao
        aberta={apagando !== undefined}
        aoMudar={fechar}
        titulo={apagando ? `Apagar ${rotuloDoPeriodo(apagando)}?` : 'Apagar semestre?'}
        descricao={
          quantasNoApagado === 0
            ? 'O semestre está vazio.'
            : quantasNoApagado === 1
              ? 'A disciplina dele, com as notas, também será apagada.'
              : `As ${quantasNoApagado} disciplinas dele, com as notas, também serão apagadas.`
        }
        rotuloConfirmar="Apagar semestre"
        perigo
        aoConfirmar={() => {
          if (apagando) void apagar(apagando);
        }}
      />
    </>
  );
}
