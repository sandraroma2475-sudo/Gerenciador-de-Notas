import { expect, test } from '@playwright/test';
import { criarDisciplina, criarSemestre, lancarNota, semViolacoes } from './ajudantes.ts';

// Telas do app com dados, nos dois esquemas de cor (as vazias estão em acessibilidade.spec.ts).
test.use({ reducedMotion: 'reduce' });

for (const esquema of ['light', 'dark'] as const) {
  test.describe(`modo ${esquema === 'light' ? 'claro' : 'escuro'}`, () => {
    test.use({ colorScheme: esquema });

    test('telas do app com dados passam no axe (WCAG 2.2 AA)', async ({ page }) => {
      await criarSemestre(page);
      await semViolacoes(page);

      await criarDisciplina(page, 'Cálculo I');
      await lancarNota(page, 'P1', '6,5');
      await lancarNota(page, 'Lista 1', '12');
      await page.getByRole('textbox', { name: /^Nota de P2,/ }).fill('abc');
      await page.getByRole('textbox', { name: /^Nota de P2,/ }).press('Tab');
      await semViolacoes(page);

      await page.getByRole('tab', { name: 'Critério' }).click();
      await page.getByRole('checkbox', { name: 'Descartar as menores notas' }).check();
      await page.getByRole('radio', { name: /^Fórmula/ }).check();
      await expect(page.getByRole('button', { name: 'Salvar critério' })).toBeVisible();
      await semViolacoes(page);

      await page.getByRole('radio', { name: /^Com partes/ }).check();
      await semViolacoes(page);
      await page.getByRole('button', { name: 'Desfazer mudanças' }).click();

      await page.getByRole('tab', { name: 'Como calculamos' }).click();
      await semViolacoes(page);

      await page.getByRole('tab', { name: 'Notas' }).click();
      await page.getByRole('button', { name: 'Adicionar avaliação' }).click();
      await expect(page.getByRole('dialog', { name: 'Nova avaliação' })).toBeVisible();
      await semViolacoes(page);
      await page.keyboard.press('Escape');

      await page.getByRole('button', { name: 'Ações de P1' }).click();
      await expect(page.getByRole('menu')).toBeVisible();
      await semViolacoes(page);
      await page.keyboard.press('Escape');

      await page.goto('/app/disciplinas');
      await expect(page.getByRole('heading', { level: 1, name: 'Disciplinas' })).toBeVisible();
      await semViolacoes(page);

      await page.goto('/app');
      await expect(page.getByRole('region', { name: 'Média do semestre' })).toBeVisible();
      await semViolacoes(page);
    });
  });
}
