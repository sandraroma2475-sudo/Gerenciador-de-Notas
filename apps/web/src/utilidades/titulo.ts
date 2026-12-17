import { useEffect } from 'react';
import { NOME_DO_PROJETO } from '../conteudo/projeto.ts';

/** Título da aba: "Página · Gerenciador Acadêmico", ou só o nome do projeto. */
export function tituloDaPagina(titulo?: string): string {
  return titulo ? `${titulo} · ${NOME_DO_PROJETO}` : NOME_DO_PROJETO;
}

/** Atualiza o título da aba; leitores de tela anunciam a página nova por ele. */
export function useTitulo(titulo?: string): void {
  useEffect(() => {
    document.title = tituloDaPagina(titulo);
  }, [titulo]);
}
