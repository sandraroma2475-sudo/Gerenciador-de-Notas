import { expect, test } from '@playwright/test';
import { cartaoDaMedia, criarDisciplina, criarSemestre, lancarNota } from './ajudantes.ts';

test.use({ reducedMotion: 'reduce' });

test('cria semestre e disciplina, lança notas e a média fica guardada no navegador', async ({ page }) => {
  await criarSemestre(page);
  await expect(page.getByRole('combobox', { name: 'Semestre' }).locator('option:checked')).toHaveText(
    '1º semestre de 2026',
  );
  await criarDisciplina(page, 'Cálculo I', { creditos: '6' });
  await expect(cartaoDaMedia(page)).toContainText('Lance alguma nota para ver a média.');

  // Provas e listas: P1 e P2 peso 3, listas peso 1. (6,5·3 + 10·1) / 4 = 7,375 → 7,38.
  await lancarNota(page, 'P1', '6,5');
  await lancarNota(page, 'Lista 1', '10');
  await expect(cartaoDaMedia(page)).toContainText('7,38');
  await expect(cartaoDaMedia(page)).toContainText('Acima da mínima até aqui');
  await expect(cartaoDaMedia(page)).toContainText('4 avaliações sem nota');

  // Recarregar não perde nada: está no IndexedDB.
  await page.reload();
  await expect(cartaoDaMedia(page)).toContainText('7,38');
  await expect(page.getByRole('textbox', { name: /^Nota de P1,/ })).toHaveValue('6,5');

  // A volta leva ao semestre da disciplina, com a média dele.
  await page.getByRole('link', { name: '1º semestre de 2026' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Seu semestre' })).toBeFocused();
  await expect(page.getByRole('region', { name: 'Média do semestre' })).toContainText('7,38');
  await expect(page.getByRole('link', { name: /Cálculo I/ })).toContainText('6 créditos-aula');
});

test('nota inválida não é salva; acima da máxima vira ponto extra', async ({ page }) => {
  await criarSemestre(page);
  await criarDisciplina(page, 'Física I');
  const p1 = page.getByRole('textbox', { name: /^Nota de P1,/ });

  await p1.fill('sete');
  await p1.press('Tab');
  await expect(page.getByText('Use um número, como 7,5.')).toBeVisible();
  await expect(p1).toHaveAttribute('aria-invalid', 'true');
  await expect(cartaoDaMedia(page)).toContainText('Lance alguma nota para ver a média.');

  await p1.fill('10,5');
  await p1.press('Enter');
  await expect(page.getByText('Passa da nota máxima: conta como ponto extra.')).toBeVisible();
  await expect(cartaoDaMedia(page)).toContainText('10,50');
});

test('adiciona, apaga e desfaz uma avaliação', async ({ page }) => {
  await criarSemestre(page);
  await criarDisciplina(page, 'Química');

  await page.getByRole('button', { name: 'Adicionar avaliação' }).click();
  const janela = page.getByRole('dialog', { name: 'Nova avaliação' });
  await janela.getByLabel('Nome', { exact: true }).fill('P3');
  await janela.getByLabel('Peso').fill('2');
  await janela.getByLabel('Nota (opcional)').fill('8');
  await janela.getByRole('button', { name: 'Adicionar' }).click();
  await expect(janela).toBeHidden();
  await expect(page.getByRole('textbox', { name: /^Nota de P3,/ })).toHaveValue('8');

  await page.getByRole('button', { name: 'Ações de P3' }).click();
  await page.getByRole('menuitem', { name: 'Apagar' }).click();
  await expect(page.getByRole('textbox', { name: /^Nota de P3,/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(page.getByRole('textbox', { name: /^Nota de P3,/ })).toHaveValue('8');
});

test('editar pelo menu abre a janela e, ao fechar, o foco volta ao botão do menu', async ({ page }) => {
  await criarSemestre(page);
  await criarDisciplina(page, 'Desenho');
  const acoes = page.getByRole('button', { name: 'Ações de P1' });
  await acoes.click();
  await page.getByRole('menuitem', { name: 'Editar' }).click();
  const janela = page.getByRole('dialog', { name: 'Editar P1' });
  await expect(janela.getByLabel('Nome', { exact: true })).toHaveValue('P1');
  await page.keyboard.press('Escape');
  await expect(janela).toBeHidden();
  await expect(acoes).toBeFocused();
});

test('descartar a menor lista muda a média e marca a descartada', async ({ page }) => {
  await criarSemestre(page);
  await criarDisciplina(page, 'Álgebra Linear');
  for (const [avaliacao, nota] of [
    ['P1', '7'],
    ['P2', '7'],
    ['Lista 1', '10'],
    ['Lista 2', '2'],
    ['Lista 3', '8'],
    ['Lista 4', '9'],
  ] as const) {
    await lancarNota(page, avaliacao, nota);
  }
  // (7·3 + 7·3 + 10 + 2 + 8 + 9) / 10 = 7,1.
  await expect(cartaoDaMedia(page)).toContainText('7,10');

  await page.getByRole('tab', { name: 'Critério' }).click();
  await page.getByRole('checkbox', { name: 'Descartar as menores notas' }).check();
  // Sem a Lista 2: (42 + 27) / 9 = 7,666… → 7,67.
  await expect(page.getByRole('region', { name: 'Com este critério, a média fica' })).toContainText('7,67');
  await expect(page.getByRole('tab', { name: 'Critério (não salvo)' })).toBeVisible();
  await page.getByRole('button', { name: 'Salvar critério' }).click();
  await expect(page.getByText('Critério salvo.', { exact: true })).toBeVisible();
  await expect(cartaoDaMedia(page)).toContainText('7,67');

  await page.getByRole('tab', { name: 'Notas' }).click();
  await expect(page.getByText('Descartada: está entre as menores')).toHaveCount(1);
});

test('fórmula: valida na hora, mostra a prévia e pede confirmação para sair sem salvar', async ({ page }) => {
  await criarSemestre(page);
  await criarDisciplina(page, 'Mecânica');
  await lancarNota(page, 'P1', '6');
  await lancarNota(page, 'P2', '8');

  await page.getByRole('tab', { name: 'Critério' }).click();
  await page.getByRole('radio', { name: /^Fórmula/ }).check();
  const formula = page.getByRole('textbox', { name: 'Fórmula' });
  await formula.fill('max(P1; P9)');
  await expect(formula).toHaveAttribute('aria-invalid', 'true');
  await expect(formula).toHaveAccessibleDescription(/Não existe avaliação chamada “P9” nesta disciplina\./);
  await expect(page.getByRole('button', { name: 'Salvar critério' })).toBeDisabled();

  await formula.fill('max(P1; P2)');
  await expect(page.getByText('Fórmula bem escrita.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Com este critério, a média fica' })).toContainText('8,00');

  // Sair da página com o rascunho pede confirmação; "Cancelar" fica.
  await page.getByRole('navigation', { name: 'App' }).getByRole('link', { name: 'Início' }).click();
  const confirmacao = page.getByRole('dialog', { name: 'Sair sem salvar o critério?' });
  await expect(confirmacao).toBeVisible();
  await confirmacao.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Mecânica' })).toBeVisible();

  await page.getByRole('button', { name: 'Salvar critério' }).click();
  await expect(cartaoDaMedia(page)).toContainText('8,00');
  await page.getByRole('tab', { name: 'Como calculamos' }).click();
  await expect(page.getByText('A média é o resultado da fórmula')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Passo a passo da média' })).toContainText('P2 = 8');
});

test('disciplina com partes: a média junta partes por créditos e as gerais pelos pesos', async ({ page }) => {
  await criarSemestre(page);
  await criarDisciplina(page, 'Fundamentos', { modelo: 'Composta (anual integrada)' });
  await expect(page.getByRole('heading', { level: 2, name: 'Parte A' })).toBeVisible();
  for (const [avaliacao, nota] of [
    ['Prova A1', '8'],
    ['Prova A2', '6'],
    ['Prova B1', '5'],
    ['Prova B2', '7'],
    ['Prova integradora 1', '7'],
    ['Prova integradora 2', '9'],
  ] as const) {
    await lancarNota(page, avaliacao, nota);
  }
  // Partes: (7·2 + 6·2) / 4 = 6,5. Gerais: 8. Final: 6,5·0,6 + 8·0,4 = 7,1.
  await expect(cartaoDaMedia(page)).toContainText('7,10');
  await expect(page.getByRole('region', { name: 'Parte A' })).toContainText('média 7,00');
});

test('apagar disciplina pede confirmação e dá para desfazer', async ({ page }) => {
  await criarSemestre(page);
  await criarDisciplina(page, 'Estatística');
  await page.getByRole('button', { name: 'Ações de Estatística' }).click();
  await page.getByRole('menuitem', { name: 'Apagar disciplina' }).click();
  const confirmacao = page.getByRole('dialog', { name: 'Apagar Estatística?' });
  await confirmacao.getByRole('button', { name: 'Apagar disciplina' }).click();

  await expect(page.getByRole('heading', { level: 1, name: 'Seu semestre' })).toBeVisible();
  await expect(page.getByText('Nenhuma disciplina neste semestre')).toBeVisible();
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(page.getByRole('link', { name: /Estatística/ })).toBeVisible();
});

test('semestre: criar outro na página de disciplinas e apagar com confirmação', async ({ page }) => {
  await criarSemestre(page);
  await page.goto('/app/disciplinas');
  await page.getByRole('button', { name: 'Novo semestre' }).click();
  const janela = page.getByRole('dialog', { name: 'Novo semestre' });
  await janela.getByRole('radio', { name: '1º semestre' }).check();
  await janela.getByLabel('Ano').fill('2026');
  await janela.getByRole('button', { name: 'Criar semestre' }).click();
  await expect(janela.getByText('Esse semestre já existe.')).toBeVisible();

  await janela.getByRole('radio', { name: '2º semestre' }).check();
  await janela.getByRole('button', { name: 'Criar semestre' }).click();
  await expect(page.getByRole('heading', { level: 2, name: '2º semestre de 2026' })).toBeVisible();

  await page.getByRole('button', { name: 'Ações de 2º semestre de 2026' }).click();
  await page.getByRole('menuitem', { name: 'Apagar semestre' }).click();
  await page
    .getByRole('dialog', { name: 'Apagar 2º semestre de 2026?' })
    .getByRole('button', { name: 'Apagar semestre' })
    .click();
  await expect(page.getByRole('heading', { level: 2, name: '2º semestre de 2026' })).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 2, name: '1º semestre de 2026' })).toBeVisible();
});
