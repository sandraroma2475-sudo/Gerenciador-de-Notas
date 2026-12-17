import { getRouteApi } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { formatarMedia } from '../../apresentacao.ts';
import { useDisciplinas, usePeriodos } from '../../dados/consultas.ts';
import { ponderadaDe } from '../../dominio/resumo.ts';
import { compararPeriodos, periodoInicial, rotuloDoPeriodo } from '../../dominio/semestres.ts';
import { Botao, Carregando, Cartao, EstadoVazio, NumeroQueConta, Selecao } from '../../ui/index.ts';
import { useTitulo } from '../../utilidades/titulo.ts';
import { JanelaDeDisciplina } from './componentes/JanelaDeDisciplina.tsx';
import { JanelaDeSemestre } from './componentes/JanelaDeSemestre.tsx';
import { ListaDeDisciplinas } from './componentes/ListaDeDisciplinas.tsx';
import estilos from './InicioDoApp.module.css';

const rota = getRouteApi('/app/');

/** Início do app: o semestre escolhido, a média dele e as disciplinas. */
export function InicioDoApp() {
  useTitulo('Início');
  const { semestre } = rota.useSearch();
  const navegar = rota.useNavigate();
  const periodos = usePeriodos();
  const disciplinas = useDisciplinas();
  const [criandoSemestre, setCriandoSemestre] = useState(false);
  const [criandoDisciplina, setCriandoDisciplina] = useState(false);

  const escolher = (id: string) => navegar({ search: { semestre: id }, replace: true });

  const atual = periodos && (periodos.find((p) => p.id === semestre) ?? periodoInicial(periodos, new Date()));
  const ordenados = periodos ? [...periodos].sort(compararPeriodos).reverse() : [];

  // O título fica sempre no mesmo lugar (carregando ou não), para o foco da troca de página não se perder.
  const topo = (
    <div className={estilos.topo}>
      <h1>Seu semestre</h1>
      {atual && (
        <div className={estilos.escolha}>
          <Selecao rotulo="Semestre" value={atual.id} onChange={(evento) => escolher(evento.target.value)}>
            {ordenados.map((periodo) => (
              <option key={periodo.id} value={periodo.id}>
                {rotuloDoPeriodo(periodo)}
                {periodo.planejado ? ' (planejado)' : ''}
              </option>
            ))}
          </Selecao>
        </div>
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

  const janelaDeSemestre = (
    <JanelaDeSemestre
      aberta={criandoSemestre}
      aoMudar={setCriandoSemestre}
      periodos={periodos}
      aoSalvar={(novo) => escolher(novo.id)}
    />
  );

  if (atual === undefined) {
    return (
      <>
        {topo}
        <EstadoVazio
          titulo="Comece pelo seu semestre"
          texto="Crie o semestre que você está cursando. Depois, as disciplinas dele, com o critério de cada professor."
          acao={
            <Botao icone={<Plus size={20} />} onClick={() => setCriandoSemestre(true)}>
              Criar semestre
            </Botao>
          }
        />
        {janelaDeSemestre}
      </>
    );
  }

  const doSemestre = disciplinas.filter((d) => d.periodoId === atual.id);
  const ponderada = ponderadaDe(doSemestre);

  return (
    <>
      {topo}

      <Cartao elemento="section" aria-labelledby="titulo-media" className={estilos.resumo}>
        <h2 id="titulo-media" className="sobretitulo">
          Média do semestre
        </h2>
        {ponderada.media === null ? (
          <>
            <p className={estilos.semMedia}>Sem média ainda</p>
            <p className={estilos.explicacao}>Ela aparece quando alguma disciplina com créditos-aula tiver média.</p>
          </>
        ) : (
          <>
            <NumeroQueConta
              valor={ponderada.media}
              formatar={(valor) => formatarMedia(valor, 2)}
              className="media-grande"
            />
            <p className={estilos.explicacao}>
              Ponderada pelos créditos-aula de {ponderada.disciplinas}{' '}
              {ponderada.disciplinas === 1 ? 'disciplina' : 'disciplinas'} com média, {ponderada.creditos}{' '}
              {ponderada.creditos === 1 ? 'crédito-aula' : 'créditos-aula'} ao todo.
            </p>
          </>
        )}
      </Cartao>

      <section aria-labelledby="titulo-disciplinas" className={estilos.secao}>
        <div className={estilos.cabecalhoDaSecao}>
          <h2 id="titulo-disciplinas">Disciplinas</h2>
          <Botao
            variante="contorno"
            tamanho="compacto"
            icone={<Plus size={18} />}
            onClick={() => setCriandoDisciplina(true)}
          >
            Nova disciplina
          </Botao>
        </div>
        {doSemestre.length === 0 ? (
          <EstadoVazio
            titulo="Nenhuma disciplina neste semestre"
            texto="Crie as disciplinas que você está cursando para acompanhar as notas."
          />
        ) : (
          <ListaDeDisciplinas disciplinas={doSemestre} />
        )}
      </section>

      <JanelaDeDisciplina
        aberta={criandoDisciplina}
        aoMudar={setCriandoDisciplina}
        periodos={periodos}
        periodoInicialId={atual.id}
      />
      {janelaDeSemestre}
    </>
  );
}
