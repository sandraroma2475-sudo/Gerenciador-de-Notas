import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/** Roda o axe (WCAG 2.2 AA) na página como está e falha listando o que achar. */
export async function semViolacoes(page: Page): Promise<void> {
  const resultado = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const resumo = resultado.violations.map(
    (v) =>
      `${v.id}: ${v.help} em ${v.nodes.map((n) => `${n.target.join(' ')} [${n.failureSummary ?? ''}]`).join('; ')}`,
  );
  expect(resumo).toEqual([]);
}

/** Cria o "1º semestre de 2026" pela tela inicial do app (banco vazio). */
export async function criarSemestre(page: Page): Promise<void> {
  await page.goto('/app');
  await page.getByRole('button', { name: 'Criar semestre' }).click();
  const janela = page.getByRole('dialog', { name: 'Novo semestre' });
  await janela.getByRole('radio', { name: '1º semestre' }).check();
  await janela.getByLabel('Ano').fill('2026');
  await janela.getByRole('button', { name: 'Criar semestre' }).click();
  await expect(page.getByRole('combobox', { name: 'Semestre' })).toHaveValue(/.+/);
}

/** Cria uma disciplina no semestre aberto e espera a página dela. */
export async function criarDisciplina(
  page: Page,
  nome: string,
  { modelo = 'Provas e listas', creditos = '4' }: { modelo?: string; creditos?: string } = {},
): Promise<void> {
  await page.getByRole('button', { name: 'Nova disciplina' }).click();
  const janela = page.getByRole('dialog', { name: 'Nova disciplina' });
  await janela.getByLabel('Nome', { exact: true }).fill(nome);
  await janela.getByLabel('Créditos-aula').fill(creditos);
  await janela.getByRole('radio', { name: modelo }).check();
  await janela.getByRole('button', { name: 'Criar disciplina' }).click();
  await expect(page.getByRole('heading', { level: 1, name: nome })).toBeVisible();
}

/** Digita a nota da avaliação e sai do campo (é assim que ela é salva). */
export async function lancarNota(page: Page, avaliacao: string, nota: string): Promise<void> {
  const campo = page.getByRole('textbox', { name: new RegExp(`^Nota de ${avaliacao},`) });
  await campo.fill(nota);
  await campo.press('Enter');
  await expect(campo).toHaveValue(nota);
}

/** O cartão com a média da disciplina ("Média" ou "Média até aqui"). */
export function cartaoDaMedia(page: Page) {
  return page.getByRole('region', { name: /^Média( até aqui)?$/ });
}
