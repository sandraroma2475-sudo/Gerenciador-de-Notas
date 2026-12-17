import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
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

        const resultado = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        const resumo = resultado.violations.map(
          (v) =>
            `${v.id}: ${v.help} em ${v.nodes.map((n) => `${n.target.join(' ')} [${n.failureSummary ?? ''}]`).join('; ')}`,
        );
        expect(resumo).toEqual([]);
      });
    }
  });
}
