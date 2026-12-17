import type { DisciplinaDados, PeriodoDados } from '@gerenciador/esquemas';
import { useNavigate } from '@tanstack/react-router';
import { type FormEvent, useState } from 'react';
import { useDados } from '../../../dados/contexto.tsx';
import { textoDoErroAoSalvar } from '../../../dados/erros.ts';
import { atualizarDisciplina, salvarDisciplina } from '../../../dados/repositorio.ts';
import { lerFormularioDeDisciplina } from '../../../dominio/formularios.ts';
import { novoId } from '../../../dominio/ids.ts';
import { type IdDoModelo, MODELOS, modeloPorId } from '../../../dominio/modelos.ts';
import { compararPeriodos, rotuloDoPeriodo } from '../../../dominio/semestres.ts';
import {
  AcoesDaJanela,
  Botao,
  Campo,
  FecharJanela,
  GrupoDeOpcoes,
  Janela,
  Selecao,
  useAvisos,
} from '../../../ui/index.ts';
import estilos from './Formulario.module.css';

interface PropsFormulario {
  readonly periodos: readonly PeriodoDados[];
  readonly periodoInicialId?: string | undefined;
  readonly disciplina?: DisciplinaDados | undefined;
  readonly aoSalvar: () => void;
}

function FormularioDeDisciplina({ periodos, periodoInicialId, disciplina, aoSalvar }: PropsFormulario) {
  const { banco } = useDados();
  const avisar = useAvisos();
  const navegar = useNavigate();
  const ordenados = [...periodos].sort(compararPeriodos).reverse();
  const [nome, setNome] = useState(disciplina?.nome ?? '');
  const [codigo, setCodigo] = useState(disciplina?.codigo ?? '');
  const [creditosAula, setCreditosAula] = useState(disciplina ? String(disciplina.creditos.aula) : '');
  const [creditosTrabalho, setCreditosTrabalho] = useState(disciplina ? String(disciplina.creditos.trabalho) : '');
  const [periodoId, setPeriodoId] = useState(disciplina?.periodoId ?? periodoInicialId ?? ordenados[0]?.id ?? '');
  const [modelo, setModelo] = useState<IdDoModelo>('provas_e_listas');
  const [erros, setErros] = useState<Readonly<Record<string, string>>>({});
  const [salvando, setSalvando] = useState(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    const leitura = lerFormularioDeDisciplina({ nome, codigo, creditosAula, creditosTrabalho, periodoId });
    if (!leitura.ok) {
      setErros(leitura.erros);
      return;
    }
    const { codigo: codigoLido, ...valores } = leitura.valor;
    setSalvando(true);
    try {
      if (disciplina) {
        await atualizarDisciplina(banco, disciplina.id, ({ codigo: _antigo, ...atual }) => ({
          ...atual,
          ...valores,
          ...(codigoLido ? { codigo: codigoLido } : {}),
        }));
        avisar({ texto: 'Dados da disciplina salvos.' });
        aoSalvar();
        return;
      }
      const nova: DisciplinaDados = {
        id: novoId(),
        ...valores,
        ...(codigoLido ? { codigo: codigoLido } : {}),
        origem: modelo === 'em_branco' ? 'manual' : 'modelo',
        ...modeloPorId(modelo).criar(novoId),
      };
      await salvarDisciplina(banco, nova);
      avisar({ texto: `${nova.nome} criada.` });
      aoSalvar();
      await navegar({ to: '/app/disciplinas/$disciplinaId', params: { disciplinaId: nova.id } });
    } catch (erro) {
      setErros({ geral: textoDoErroAoSalvar(erro) });
      setSalvando(false);
    }
  }

  return (
    <form className={estilos.formulario} onSubmit={enviar} noValidate>
      <Campo
        rotulo="Nome"
        placeholder="Ex.: Cálculo para Funções de Uma Variável"
        value={nome}
        maxLength={160}
        onChange={(evento) => setNome(evento.target.value)}
        erro={erros.nome}
      />
      <Campo
        rotulo="Código (opcional)"
        placeholder="Ex.: MAT2453"
        autoCapitalize="characters"
        autoComplete="off"
        spellCheck={false}
        value={codigo}
        maxLength={14}
        onChange={(evento) => setCodigo(evento.target.value)}
        erro={erros.codigo}
      />
      <div className={estilos.par}>
        <Campo
          rotulo="Créditos-aula"
          inputMode="numeric"
          autoComplete="off"
          placeholder="0"
          value={creditosAula}
          onChange={(evento) => setCreditosAula(evento.target.value)}
          erro={erros.creditosAula}
        />
        <Campo
          rotulo="Créditos-trabalho"
          inputMode="numeric"
          autoComplete="off"
          placeholder="0"
          value={creditosTrabalho}
          onChange={(evento) => setCreditosTrabalho(evento.target.value)}
          erro={erros.creditosTrabalho}
        />
      </div>
      <p className={estilos.nota}>
        Os créditos estão no JupiterWeb. Na média ponderada do semestre, só os créditos-aula pesam.
      </p>
      <Selecao
        rotulo="Semestre"
        value={periodoId}
        onChange={(evento) => setPeriodoId(evento.target.value)}
        erro={erros.periodoId}
      >
        {ordenados.map((periodo) => (
          <option key={periodo.id} value={periodo.id}>
            {rotuloDoPeriodo(periodo)}
          </option>
        ))}
      </Selecao>
      {!disciplina && (
        <GrupoDeOpcoes
          rotulo="Como começar o critério?"
          dica="É só um ponto de partida: depois dá para mudar pesos, avaliações e regras, conforme o critério do professor no e-Disciplinas."
          aparencia="cartoes"
          opcoes={MODELOS.map(({ id, nome: rotulo, descricao }) => ({ valor: id, rotulo, descricao }))}
          valor={modelo}
          aoMudar={setModelo}
        />
      )}
      {erros.geral && (
        <p role="alert" className={estilos.erroGeral}>
          {erros.geral}
        </p>
      )}
      <AcoesDaJanela>
        <FecharJanela>
          <Botao variante="contorno">Cancelar</Botao>
        </FecharJanela>
        <Botao type="submit" carregando={salvando} textoCarregando="Salvando…">
          {disciplina ? 'Salvar' : 'Criar disciplina'}
        </Botao>
      </AcoesDaJanela>
    </form>
  );
}

export interface PropsJanelaDeDisciplina {
  readonly aberta: boolean;
  readonly aoMudar: (aberta: boolean) => void;
  readonly periodos: readonly PeriodoDados[];
  /** Semestre já escolhido ao criar. */
  readonly periodoInicialId?: string | undefined;
  /** Disciplina a editar; sem ela, cria uma nova (e abre a página dela). */
  readonly disciplina?: DisciplinaDados | undefined;
}

export function JanelaDeDisciplina({
  aberta,
  aoMudar,
  periodos,
  periodoInicialId,
  disciplina,
}: PropsJanelaDeDisciplina) {
  return (
    <Janela titulo={disciplina ? 'Editar disciplina' : 'Nova disciplina'} aberta={aberta} aoMudar={aoMudar}>
      <FormularioDeDisciplina
        periodos={periodos}
        periodoInicialId={periodoInicialId}
        disciplina={disciplina}
        aoSalvar={() => aoMudar(false)}
      />
    </Janela>
  );
}
