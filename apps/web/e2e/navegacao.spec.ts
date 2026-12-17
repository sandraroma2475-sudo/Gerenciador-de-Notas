import { expect, test } from '@playwright/test';

test('"Pular para o conteúdo" é o primeiro item do teclado e leva ao conteúdo', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const pular = page.getByRole('link', { name: 'Pular para o conteúdo' });
  await expect(pular).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main#conteudo')).toBeFocused();
});

test('trocar de página atualiza o título da aba e põe o foco no título da página', async ({ page, isMobile }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Gerenciador Acadêmico');

  if (isMobile) {
    await page.getByRole('button', { name: 'Abrir menu' }).click();
    await page.getByRole('menuitem', { name: 'Como tratamos seus dados' }).click();
  } else {
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Seus dados' }).click();
  }

  await expect(page).toHaveURL(/\/como-tratamos-seus-dados$/);
  await expect(page).toHaveTitle('Como tratamos seus dados · Gerenciador Acadêmico');
  await expect(page.getByRole('heading', { level: 1, name: 'Como tratamos seus dados' })).toBeFocused();
});

test('o menu do celular abre com o teclado e fecha com Esc', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Só existe no celular.');
  await page.goto('/');
  const botao = page.getByRole('button', { name: 'Abrir menu' });
  await botao.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menu')).toBeVisible();
  await expect(page.getByRole('menuitem').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toBeHidden();
  await expect(botao).toBeFocused();
});

test('a navegação do app marca a página atual', async ({ page }) => {
  await page.goto('/app');
  const navegacao = page.getByRole('navigation', { name: 'App' });
  await expect(navegacao).toBeVisible();
  await expect(navegacao.getByRole('link', { name: 'Início' })).toHaveAttribute('aria-current', 'page');

  await navegacao.getByRole('link', { name: 'Simular' }).click();
  await expect(page).toHaveURL(/\/app\/simular$/);
  await expect(navegacao.getByRole('link', { name: 'Simular' })).toHaveAttribute('aria-current', 'page');
  await expect(navegacao.getByRole('link', { name: 'Início' })).not.toHaveAttribute('aria-current', 'page');
});

test('endereço inexistente mostra a página 404 com caminho de volta', async ({ page }) => {
  await page.goto('/isto-nao-existe');
  await expect(page.getByRole('heading', { level: 1, name: 'Esta página não existe' })).toBeVisible();
  await page.getByRole('link', { name: 'Ir para o início' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('nenhum erro no console ao abrir as páginas públicas', async ({ page }) => {
  const erros: string[] = [];
  page.on('console', (mensagem) => {
    if (mensagem.type() === 'error') erros.push(mensagem.text());
  });
  page.on('pageerror', (erro) => erros.push(erro.message));
  for (const caminho of ['/', '/como-tratamos-seus-dados', '/privacidade', '/termos', '/criadora', '/app']) {
    await page.goto(caminho);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
  expect(erros).toEqual([]);
});
