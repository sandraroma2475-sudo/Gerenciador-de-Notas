import { expect, test } from '@playwright/test';

test.use({ reducedMotion: 'reduce' });

test('a P2 da página inicial muda a média pelo teclado', async ({ page }) => {
  await page.goto('/');
  const p2 = page.getByRole('slider', { name: 'Nota da P2' });
  const demonstracao = page.getByRole('figure', { name: 'arraste a P2 e veja a média mudar' });

  // Começa com 3 na P2: (4,5·3 + 3·3 + 9 + 6) / 8 = 4,6875 → 4,69, perto da mínima.
  await expect(p2).toHaveAttribute('aria-valuetext', '3,0');
  await expect(demonstracao.getByText('4,69', { exact: true }).last()).toBeAttached();
  await expect(demonstracao.getByText('Atenção: perto da mínima', { exact: true })).toBeVisible();

  // 10 na P2: (13,5 + 30 + 15) / 8 = 7,3125 → 7,31, aprovado.
  await p2.focus();
  await page.keyboard.press('End');
  await expect(p2).toHaveAttribute('aria-valuetext', '10,0');
  await expect(demonstracao.getByText('7,31', { exact: true }).last()).toBeAttached();
  await expect(demonstracao.getByText('Aprovado', { exact: true })).toBeVisible();

  // A nota necessária não depende do controle: 3,84 para fechar com 5.
  await expect(demonstracao.getByText('Para fechar com 5, a P2 precisa de 3,84.')).toBeVisible();
});
