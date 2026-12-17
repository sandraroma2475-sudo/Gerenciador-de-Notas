import type { PeriodoDados } from '@gerenciador/esquemas';
import { type FormEvent, useState } from 'react';
import { useDados } from '../../../dados/contexto.tsx';
import { textoDoErroAoSalvar } from '../../../dados/erros.ts';
import { salvarPeriodo } from '../../../dados/repositorio.ts';
import { lerFormularioDePeriodo } from '../../../dominio/formularios.ts';
import { novoId } from '../../../dominio/ids.ts';
import {
  periodoRepetido,
  rotuloDoPeriodo,
  semestreDaData,
  TIPOS_DE_PERIODO,
  type TipoDePeriodo,
} from '../../../dominio/semestres.ts';
import {
  AcoesDaJanela,
  Botao,
  CaixaDeSelecao,
  Campo,
  FecharJanela,
  GrupoDeOpcoes,
  Janela,
  useAvisos,
} from '../../../ui/index.ts';
import estilos from './Formulario.module.css';

interface PropsFormulario {
  readonly periodos: readonly PeriodoDados[];
  readonly periodo?: PeriodoDados | undefined;
  readonly aoSalvar: (periodo: PeriodoDados) => void;
}

function FormularioDeSemestre({ periodos, periodo, aoSalvar }: PropsFormulario) {
  const { banco } = useDados();
  const avisar = useAvisos();
  const sugestao = semestreDaData(new Date());
  const [tipo, setTipo] = useState<TipoDePeriodo>(periodo?.tipo ?? sugestao.tipo);
  const [ano, setAno] = useState(String(periodo?.ano ?? sugestao.ano));
  const [rotulo, setRotulo] = useState(periodo?.rotulo ?? '');
  const [planejado, setPlanejado] = useState(periodo?.planejado ?? false);
  const [erros, setErros] = useState<Readonly<Record<string, string>>>({});
  const [salvando, setSalvando] = useState(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    const leitura = lerFormularioDePeriodo({ ano, tipo, planejado });
    if (!leitura.ok) {
      setErros(leitura.erros);
      return;
    }
    if (periodoRepetido(periodos, leitura.valor.ano, tipo, periodo?.id)) {
      setErros({ ano: 'Esse semestre já existe.' });
      return;
    }
    const nome = tipo === 'outro' ? rotulo.trim() : '';
    if (nome.length > 60) {
      setErros({ rotulo: 'Use no máximo 60 caracteres.' });
      return;
    }
    const novo: PeriodoDados = { id: periodo?.id ?? novoId(), ...leitura.valor, ...(nome ? { rotulo: nome } : {}) };
    setSalvando(true);
    try {
      const salvo = await salvarPeriodo(banco, novo);
      avisar({ texto: periodo ? 'Semestre atualizado.' : `${rotuloDoPeriodo(salvo)} criado.` });
      aoSalvar(salvo);
    } catch (erro) {
      setErros({ geral: textoDoErroAoSalvar(erro) });
      setSalvando(false);
    }
  }

  return (
    <form className={estilos.formulario} onSubmit={enviar} noValidate>
      <GrupoDeOpcoes
        rotulo="Qual período?"
        opcoes={TIPOS_DE_PERIODO}
        valor={tipo}
        aoMudar={(valor) => {
          setTipo(valor);
          setErros({});
        }}
      />
      <Campo
        rotulo="Ano"
        inputMode="numeric"
        autoComplete="off"
        value={ano}
        onChange={(evento) => setAno(evento.target.value)}
        erro={erros.ano}
      />
      {tipo === 'outro' && (
        <Campo
          rotulo="Nome do período (opcional)"
          dica="Ex.: Verão, intercâmbio."
          value={rotulo}
          maxLength={60}
          onChange={(evento) => setRotulo(evento.target.value)}
          erro={erros.rotulo}
        />
      )}
      <CaixaDeSelecao
        rotulo="É um semestre futuro"
        dica="Para planejar disciplinas que você ainda vai cursar."
        checked={planejado}
        onChange={(evento) => setPlanejado(evento.target.checked)}
      />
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
          {periodo ? 'Salvar' : 'Criar semestre'}
        </Botao>
      </AcoesDaJanela>
    </form>
  );
}

export interface PropsJanelaDeSemestre {
  readonly aberta: boolean;
  readonly aoMudar: (aberta: boolean) => void;
  readonly periodos: readonly PeriodoDados[];
  /** Semestre a editar; sem ele, cria um novo. */
  readonly periodo?: PeriodoDados | undefined;
  readonly aoSalvar?: (periodo: PeriodoDados) => void;
}

/** Cria ou edita um semestre (ou outro período letivo). */
export function JanelaDeSemestre({ aberta, aoMudar, periodos, periodo, aoSalvar }: PropsJanelaDeSemestre) {
  return (
    <Janela titulo={periodo ? 'Editar semestre' : 'Novo semestre'} aberta={aberta} aoMudar={aoMudar}>
      <FormularioDeSemestre
        key={periodo?.id ?? 'novo'}
        periodos={periodos}
        periodo={periodo}
        aoSalvar={(salvo) => {
          aoMudar(false);
          aoSalvar?.(salvo);
        }}
      />
    </Janela>
  );
}
