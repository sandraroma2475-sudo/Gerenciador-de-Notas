/**
 * Tipos do motor de notas.
 *
 * O motor só calcula: recebe dados já validados (ver o pacote de esquemas) e
 * devolve resultados. Nenhuma função aqui lê relógio, rede ou armazenamento.
 */

/** Uma avaliação de uma disciplina: prova, lista, trabalho, laboratório... */
export interface Avaliacao {
  readonly id: string;
  readonly nome: string;
  /**
   * Categoria livre ("Prova", "Atividade", "Trabalho", "Laboratório"...).
   * Comparada sem diferenciar maiúsculas, minúsculas e acentos.
   */
  readonly tipo: string;
  /**
   * Nome da variável na fórmula (ex.: "P1", "PSUB"). Se ausente, provas,
   * atividades e trabalhos ganham P1.., E1.., T1.. pela ordem dentro do tipo.
   */
  readonly variavel?: string | undefined;
  /** Nota obtida; `null` enquanto a avaliação não tem nota. */
  readonly nota: number | null;
  /** Nota máxima desta avaliação. Ausente ou ≤ 0: vale a escala do critério. */
  readonly notaMaxima?: number | undefined;
  /** Peso da avaliação na média (ou dentro do seu tipo, no cálculo por tipo). */
  readonly peso: number;
  /** `false` tira a avaliação do cálculo sem apagá-la. Padrão: `true`. */
  readonly ativa?: boolean | undefined;
}

/** Descarta as N menores notas (normalizadas pela nota máxima) de certos tipos. */
export interface RegraDescarte {
  readonly quantidade: number;
  /** Tipos aos quais a regra se aplica, ex.: ["Atividade"]. */
  readonly tipos: readonly string[];
}

/** Média ponderada pelos pesos, com cada nota normalizada pela sua nota máxima. */
export interface EstrategiaPonderada {
  readonly tipo: 'ponderada';
  readonly descartarMenores?: RegraDescarte | undefined;
  /** Avaliações sem nota contam como zero. Padrão: ficam fora do cálculo. */
  readonly faltanteComoZero?: boolean | undefined;
}

/** Média dentro de cada tipo e, depois, média ponderada entre os tipos. */
export interface EstrategiaPorTipo {
  readonly tipo: 'porTipo';
  /** Peso de cada tipo na média final, ex.: { Prova: 7, Atividade: 3 }. */
  readonly pesosPorTipo: Readonly<Record<string, number>>;
  /** Peso dos tipos que não aparecem em `pesosPorTipo`. Padrão: 1, como na v1. */
  readonly pesoTiposNaoListados?: number | undefined;
  readonly descartarMenores?: RegraDescarte | undefined;
  readonly faltanteComoZero?: boolean | undefined;
}

/** Média dada por uma fórmula escrita pela pessoa (linguagem própria, sem `eval`). */
export interface EstrategiaFormula {
  readonly tipo: 'formula';
  readonly expressao: string;
  /**
   * Variáveis de grupo além das padrão (P = Prova, E = Atividade,
   * T = Trabalho), ex.: { L: "Laboratório" }. Cada grupo vale a média
   * ponderada das notas do tipo e também gera L1, L2... por avaliação.
   */
  readonly grupos?: Readonly<Record<string, string>> | undefined;
}

export type EstrategiaSimples = EstrategiaPonderada | EstrategiaPorTipo | EstrategiaFormula;

/**
 * Disciplina com componentes (como a anual integrada da Poli): média dos
 * componentes ponderada pelos créditos, combinada com a média das avaliações
 * gerais da própria disciplina (ex.: provas integradoras).
 */
export interface EstrategiaComposta {
  readonly tipo: 'composta';
  /** Peso da parte dos componentes, ex.: 60. */
  readonly pesoComponentes: number;
  /** Peso da parte das avaliações gerais, ex.: 40. */
  readonly pesoGerais: number;
}

export type Estrategia = EstrategiaSimples | EstrategiaComposta;

/** Como a disciplina transforma avaliações em média e em situação. */
export interface Criterio {
  /** Escala da média final, ex.: 10. */
  readonly escala: number;
  /** Nota mínima para aprovação, ex.: 5. A frequência é tratada à parte. */
  readonly notaMinima: number;
  /** Casas decimais da média exibida e usada na situação, ex.: 2. */
  readonly casasDecimais: number;
  /**
   * Fração da nota mínima a partir da qual a situação é "atenção" em vez de
   * "reprovado" (v1: 0,9). Use 1 para não ter faixa de atenção.
   */
  readonly margemAtencao?: number | undefined;
  readonly estrategia: Estrategia;
}

/** Componente de uma disciplina composta (ex.: Cálculo dentro da anual). */
export interface Componente {
  readonly id: string;
  readonly nome: string;
  readonly creditos: number;
  readonly estrategia: EstrategiaSimples;
  readonly avaliacoes: readonly Avaliacao[];
}

/** O mínimo que o motor precisa saber de uma disciplina para calcular. */
export interface DisciplinaCalculo {
  readonly criterio: Criterio;
  /** Avaliações da disciplina; na composta, são as avaliações gerais. */
  readonly avaliacoes: readonly Avaliacao[];
  readonly componentes?: readonly Componente[] | undefined;
}

/** Situação considerando só a nota. A frequência é avaliada em `calcularFaltas`. */
export type Situacao = 'aprovado' | 'atencao' | 'reprovado' | 'indefinido';

export type MotivoSemMedia =
  | 'sem_avaliacoes_com_nota'
  | 'soma_dos_pesos_zero'
  | 'erro_na_formula'
  | 'sem_componentes'
  | 'componentes_incompletos'
  | 'gerais_sem_nota'
  | 'criterio_invalido';

export type CodigoErroFormula =
  | 'vazia'
  | 'muito_longa'
  | 'muito_aninhada'
  | 'caractere_invalido'
  | 'sintaxe'
  | 'funcao_desconhecida'
  | 'argumentos'
  | 'variavel_desconhecida'
  | 'variavel_sem_nota'
  | 'redefinicao'
  | 'tipo'
  | 'divisao_por_zero'
  | 'resultado_invalido';

export interface ErroFormula {
  readonly codigo: CodigoErroFormula;
  readonly mensagem: string;
  /** Posição (0 = primeiro caractere) onde o problema começa, quando se sabe. */
  readonly posicao?: number | undefined;
}

/** Um passo do detalhamento do cálculo, em dados. `descreverPasso` gera o texto. */
export type Passo =
  | {
      readonly tipo: 'descarte';
      readonly avaliacaoId: string;
      readonly nome: string;
      readonly nota: number;
      readonly notaMaxima: number;
      readonly ordem: number;
      readonly quantidade: number;
    }
  | {
      readonly tipo: 'faltante';
      readonly avaliacaoId: string;
      readonly nome: string;
      readonly comoZero: boolean;
    }
  | {
      readonly tipo: 'contribuicao';
      readonly avaliacaoId: string;
      readonly nome: string;
      readonly nota: number;
      readonly notaMaxima: number;
      readonly peso: number;
      readonly somaPesos: number;
      /** Parcela da média na escala 0 a 1. */
      readonly contribuicao: number;
    }
  | {
      readonly tipo: 'mediaDoTipo';
      readonly tipoAvaliacao: string;
      readonly media: number;
      readonly pesoDoTipo: number;
    }
  | { readonly tipo: 'tipoSemPeso'; readonly tipoAvaliacao: string }
  | { readonly tipo: 'variavel'; readonly nome: string; readonly valor: number }
  | { readonly tipo: 'definicao'; readonly nome: string; readonly valor: number }
  | {
      readonly tipo: 'componente';
      readonly componenteId: string;
      readonly nome: string;
      readonly creditos: number;
      readonly media: number | null;
    }
  | {
      readonly tipo: 'parte';
      readonly parte: 'componentes' | 'gerais';
      readonly peso: number;
      readonly media: number | null;
    }
  | { readonly tipo: 'resultado'; readonly media: number; readonly escala: number };

export interface MediaDoTipo {
  readonly tipo: string;
  readonly media: number;
  readonly pesoDoTipo: number;
  readonly avaliacoes: number;
}

/** Resultado sem arredondamento nem situação (de um componente, por exemplo). */
export interface ResultadoParcial {
  /** Média na escala do critério, sem arredondar. `null` quando não há como calcular. */
  readonly media: number | null;
  /** Ids das avaliações que entraram no cálculo. */
  readonly consideradas: readonly string[];
  /** Ids descartados pela regra de descarte. */
  readonly descartadas: readonly string[];
  /** Ids ativos sem nota (ficaram fora ou contaram como zero). */
  readonly semNota: readonly string[];
  readonly passos: readonly Passo[];
  readonly motivo?: MotivoSemMedia | undefined;
  readonly erroFormula?: ErroFormula | undefined;
  readonly mediasPorTipo?: readonly MediaDoTipo[] | undefined;
}

export interface ResultadoComponente extends ResultadoParcial {
  readonly componenteId: string;
  readonly nome: string;
  readonly creditos: number;
}

export interface ResultadoMedia extends ResultadoParcial {
  /** Média arredondada em `casasDecimais`; é a que decide a situação. */
  readonly mediaArredondada: number | null;
  readonly situacao: Situacao;
  /** Só na estratégia composta. */
  readonly componentes?: readonly ResultadoComponente[] | undefined;
}
