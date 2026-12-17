import type { AvaliacaoDados, DisciplinaDados } from '@gerenciador/esquemas';
import { formatarNumero } from '@gerenciador/motor-notas';
import { type FormEvent, useId, useState } from 'react';
import { tiposPresentes, todasAsAvaliacoes, variavelEmUso } from '../../../dominio/edicao.ts';
import { lerFormularioDeAvaliacao } from '../../../dominio/formularios.ts';
import { novoId } from '../../../dominio/ids.ts';
import { TIPOS_SUGERIDOS } from '../../../dominio/modelos.ts';
import { AcoesDaJanela, Botao, Campo, FecharJanela, Janela } from '../../../ui/index.ts';
import estilos from '../componentes/Formulario.module.css';

function texto(valor: number | null | undefined): string {
  return valor === null || valor === undefined ? '' : formatarNumero(valor);
}

interface PropsFormulario {
  readonly disciplina: DisciplinaDados;
  readonly avaliacao?: AvaliacaoDados | undefined;
  readonly usaVariavel: boolean;
  readonly aoSalvar: (avaliacao: AvaliacaoDados) => Promise<boolean>;
}

function FormularioDeAvaliacao({ disciplina, avaliacao, usaVariavel, aoSalvar }: PropsFormulario) {
  const idTipos = useId();
  const escala = disciplina.criterio.escala;
  const [nome, setNome] = useState(avaliacao?.nome ?? '');
  const [tipo, setTipo] = useState(avaliacao?.tipo ?? 'Prova');
  const [peso, setPeso] = useState(texto(avaliacao?.peso ?? 1));
  const [notaMaxima, setNotaMaxima] = useState(texto(avaliacao?.notaMaxima));
  const [nota, setNota] = useState(texto(avaliacao?.nota));
  const [variavel, setVariavel] = useState(avaliacao?.variavel ?? '');
  const [erros, setErros] = useState<Readonly<Record<string, string>>>({});
  const [salvando, setSalvando] = useState(false);
  const sugestoes = [...new Set([...tiposPresentes(todasAsAvaliacoes(disciplina)), ...TIPOS_SUGERIDOS])];

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    const leitura = lerFormularioDeAvaliacao({ nome, tipo, peso, notaMaxima, nota, variavel }, escala);
    if (!leitura.ok) {
      setErros(leitura.erros);
      return;
    }
    const valores = leitura.valor;
    if (valores.variavel !== undefined && variavelEmUso(disciplina, valores.variavel, avaliacao?.id)) {
      setErros({ variavel: 'Outra avaliação desta disciplina já usa esse nome.' });
      return;
    }
    const nova: AvaliacaoDados = {
      id: avaliacao?.id ?? novoId(),
      nome: valores.nome,
      tipo: valores.tipo,
      nota: valores.nota,
      peso: valores.peso,
      ...(valores.notaMaxima !== undefined ? { notaMaxima: valores.notaMaxima } : {}),
      ...(valores.variavel !== undefined ? { variavel: valores.variavel } : {}),
      ...(avaliacao?.ativa === false ? { ativa: false } : {}),
      ...(avaliacao?.data !== undefined ? { data: avaliacao.data } : {}),
    };
    setSalvando(true);
    if (!(await aoSalvar(nova))) setSalvando(false);
  }

  return (
    <form className={estilos.formulario} onSubmit={enviar} noValidate>
      <Campo
        rotulo="Nome"
        placeholder="Ex.: P1, Lista 3"
        value={nome}
        maxLength={80}
        onChange={(evento) => setNome(evento.target.value)}
        erro={erros.nome}
      />
      <Campo
        rotulo="Tipo"
        list={idTipos}
        dica="Provas, atividades e trabalhos viram P, E e T nas fórmulas."
        value={tipo}
        maxLength={40}
        onChange={(evento) => setTipo(evento.target.value)}
        erro={erros.tipo}
      />
      <datalist id={idTipos}>
        {sugestoes.map((sugestao) => (
          <option key={sugestao} value={sugestao} />
        ))}
      </datalist>
      <div className={estilos.par}>
        <Campo
          rotulo="Peso"
          inputMode="decimal"
          autoComplete="off"
          value={peso}
          onChange={(evento) => setPeso(evento.target.value)}
          erro={erros.peso}
        />
        <Campo
          rotulo="Vale"
          inputMode="decimal"
          autoComplete="off"
          placeholder={formatarNumero(escala)}
          dica={`Vazio: vale ${formatarNumero(escala)}, como a disciplina.`}
          value={notaMaxima}
          onChange={(evento) => setNotaMaxima(evento.target.value)}
          erro={erros.notaMaxima}
        />
      </div>
      <Campo
        rotulo="Nota (opcional)"
        inputMode="decimal"
        autoComplete="off"
        dica="Pode deixar vazio e lançar depois."
        value={nota}
        onChange={(evento) => setNota(evento.target.value)}
        erro={erros.nota}
      />
      {usaVariavel && (
        <Campo
          rotulo="Nome na fórmula (opcional)"
          placeholder="Ex.: PSUB"
          dica="Sem nome, ela vira P1, P2… pela ordem dentro do tipo."
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          value={variavel}
          maxLength={24}
          onChange={(evento) => setVariavel(evento.target.value)}
          erro={erros.variavel}
        />
      )}
      <AcoesDaJanela>
        <FecharJanela>
          <Botao variante="contorno">Cancelar</Botao>
        </FecharJanela>
        <Botao type="submit" carregando={salvando} textoCarregando="Salvando…">
          {avaliacao ? 'Salvar' : 'Adicionar'}
        </Botao>
      </AcoesDaJanela>
    </form>
  );
}

export interface PropsJanelaDeAvaliacao {
  readonly aberta: boolean;
  readonly aoMudar: (aberta: boolean) => void;
  readonly disciplina: DisciplinaDados;
  /** Avaliação a editar; sem ela, cria uma nova. */
  readonly avaliacao?: AvaliacaoDados | undefined;
  /** Mostra o campo do nome na fórmula (quando a lista dela é calculada por fórmula). */
  readonly usaVariavel: boolean;
  /** Onde a avaliação nova vai entrar, para o título ("Nova avaliação em Cálculo"). */
  readonly onde?: string | undefined;
  readonly aoSalvar: (avaliacao: AvaliacaoDados) => Promise<boolean>;
}

export function JanelaDeAvaliacao({
  aberta,
  aoMudar,
  disciplina,
  avaliacao,
  usaVariavel,
  onde,
  aoSalvar,
}: PropsJanelaDeAvaliacao) {
  const titulo = avaliacao ? `Editar ${avaliacao.nome}` : onde ? `Nova avaliação em ${onde}` : 'Nova avaliação';
  return (
    <Janela titulo={titulo} aberta={aberta} aoMudar={aoMudar}>
      <FormularioDeAvaliacao
        key={avaliacao?.id ?? 'nova'}
        disciplina={disciplina}
        avaliacao={avaliacao}
        usaVariavel={usaVariavel}
        aoSalvar={aoSalvar}
      />
    </Janela>
  );
}
