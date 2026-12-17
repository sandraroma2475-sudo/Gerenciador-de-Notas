import type { ComponenteDados } from '@gerenciador/esquemas';
import { type FormEvent, useState } from 'react';
import { lerFormularioDaParte } from '../../../dominio/formularios.ts';
import { AcoesDaJanela, Botao, Campo, FecharJanela, Janela } from '../../../ui/index.ts';
import estilos from '../componentes/Formulario.module.css';

interface PropsFormulario {
  readonly parte?: ComponenteDados | undefined;
  readonly aoSalvar: (dados: { readonly nome: string; readonly creditos: number }) => Promise<boolean>;
}

function FormularioDaParte({ parte, aoSalvar }: PropsFormulario) {
  const [nome, setNome] = useState(parte?.nome ?? '');
  const [creditos, setCreditos] = useState(parte ? String(parte.creditos) : '');
  const [erros, setErros] = useState<Readonly<Record<string, string>>>({});
  const [salvando, setSalvando] = useState(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    const leitura = lerFormularioDaParte({ nome, creditos });
    if (!leitura.ok) {
      setErros(leitura.erros);
      return;
    }
    setSalvando(true);
    if (!(await aoSalvar(leitura.valor))) setSalvando(false);
  }

  return (
    <form className={estilos.formulario} onSubmit={enviar} noValidate>
      <Campo
        rotulo="Nome da parte"
        placeholder="Ex.: Cálculo"
        value={nome}
        maxLength={160}
        onChange={(evento) => setNome(evento.target.value)}
        erro={erros.nome}
      />
      <Campo
        rotulo="Créditos"
        inputMode="numeric"
        autoComplete="off"
        dica="As partes se juntam na média pelos créditos de cada uma."
        value={creditos}
        onChange={(evento) => setCreditos(evento.target.value)}
        erro={erros.creditos}
      />
      <AcoesDaJanela>
        <FecharJanela>
          <Botao variante="contorno">Cancelar</Botao>
        </FecharJanela>
        <Botao type="submit" carregando={salvando} textoCarregando="Salvando…">
          {parte ? 'Salvar' : 'Adicionar parte'}
        </Botao>
      </AcoesDaJanela>
    </form>
  );
}

export interface PropsJanelaDeParte {
  readonly aberta: boolean;
  readonly aoMudar: (aberta: boolean) => void;
  readonly parte?: ComponenteDados | undefined;
  readonly aoSalvar: (dados: { readonly nome: string; readonly creditos: number }) => Promise<boolean>;
}

/** Cria ou renomeia uma parte de disciplina composta (ex.: Cálculo dentro da anual). */
export function JanelaDeParte({ aberta, aoMudar, parte, aoSalvar }: PropsJanelaDeParte) {
  return (
    <Janela titulo={parte ? `Editar ${parte.nome}` : 'Nova parte'} aberta={aberta} aoMudar={aoMudar}>
      <FormularioDaParte key={parte?.id ?? 'nova'} parte={parte} aoSalvar={aoSalvar} />
    </Janela>
  );
}
