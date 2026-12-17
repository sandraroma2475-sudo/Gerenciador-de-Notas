import { Tabs } from 'radix-ui';
import type { ReactNode } from 'react';
import estilos from './Abas.module.css';

export interface Aba {
  readonly valor: string;
  readonly rotulo: string;
  /** Marca a aba com um ponto e avisa leitores de tela (ex.: "não salvo"). */
  readonly marca?: string | undefined;
  readonly conteudo: ReactNode;
}

export interface PropsAbas {
  readonly abas: readonly Aba[];
  /** Nome do grupo de abas, para leitores de tela. */
  readonly rotulo: string;
  readonly valorInicial?: string;
  readonly valor?: string;
  readonly aoMudar?: (valor: string) => void;
  /**
   * Mantém as abas escondidas montadas, para não perder o que foi digitado
   * nelas (ex.: um rascunho) ao trocar de aba.
   */
  readonly manterMontadas?: boolean;
}

/** Abas com setas do teclado e atributos ARIA do padrão "tabs". */
export function Abas({ abas, rotulo, valorInicial, valor, aoMudar, manterMontadas = false }: PropsAbas) {
  return (
    <Tabs.Root defaultValue={valorInicial ?? abas[0]?.valor} value={valor} onValueChange={aoMudar}>
      <Tabs.List className={estilos.lista} aria-label={rotulo}>
        {abas.map((aba) => (
          <Tabs.Trigger key={aba.valor} value={aba.valor} className={estilos.aba}>
            {aba.rotulo}
            {aba.marca && (
              <>
                <span className={estilos.marca} aria-hidden="true" />
                <span className="so-leitor"> ({aba.marca})</span>
              </>
            )}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {abas.map((aba) => (
        <Tabs.Content
          key={aba.valor}
          value={aba.valor}
          className={estilos.painel}
          {...(manterMontadas ? { forceMount: true } : {})}
        >
          {aba.conteudo}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
