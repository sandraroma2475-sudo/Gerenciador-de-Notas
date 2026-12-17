import { expect, test } from '@playwright/test';
import { semViolacoes } from './ajudantes.ts';
import { PAGINAS } from './paginas.ts';

// Movimento reduzido: as animações terminam na hora e o axe mede as cores finais.
test.use({ reducedMotion: 'reduce' });

for (const esquema of ['light', 'dark'] as const) {
  test.describe(`modo ${esquema === 'light' ? 'claro' : 'escuro'}`, () => {
    test.use({ colorScheme: esquema });

    for (const { caminho, titulo } of PAGINAS) {
      test(`${caminho} passa no axe (WCAG 2.2 AA)`, async ({ page }) => {
        await page.goto(caminho);
        await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible();
        await semViolacoes(page);
      });
    }
  });
}
