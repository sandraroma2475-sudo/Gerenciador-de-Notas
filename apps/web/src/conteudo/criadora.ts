/*
 * Quem fez o site. Aparece em /criadora e na Política de privacidade (como
 * responsável pelos dados). Com `nome` null, as páginas mostram um texto genérico.
 */
export interface Criadora {
  /** Nome como deve aparecer no site. */
  readonly nome: string | null;
  /** Curso e momento na graduação. */
  readonly curso: string | null;
  /** Parágrafos curtos, em primeira pessoa. */
  readonly bio: readonly string[];
  /** Links públicos (LinkedIn, GitHub, portfólio). */
  readonly links: readonly { readonly rotulo: string; readonly url: string }[];
}

export const CRIADORA: Criadora = {
  nome: 'Izabella Romagnoli',
  curso: 'segundo ano de Engenharia de Petróleo, ingressante de 2025',
  bio: [
    'Desenvolvi o protótipo desse projeto há um ano e vim usando ele nesse modo até perceber que ele poderia ter impacto na vida de muito mais estudantes, que sofrem diariamente com a conta manual das notas na calculadora. Desse modo, resolvi democratizar o acesso à plataforma por meio de um software atualizado e moderno, que configura as matérias de um jeito rápido e fácil.',
  ],
  links: [
    { rotulo: 'LinkedIn', url: 'https://www.linkedin.com/in/izabella-romagnoli-869a7137b/' },
    { rotulo: 'GitHub', url: 'https://github.com/sandraroma2475-sudo' },
  ],
};
