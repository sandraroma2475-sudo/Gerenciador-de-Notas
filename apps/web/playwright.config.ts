import { defineConfig, devices } from '@playwright/test';

/*
 * Testes de ponta a ponta e de acessibilidade, contra o build de produção.
 * Para usar um Chrome já instalado em vez do Chromium do Playwright, defina
 * CHROMIUM_PATH com o caminho do executável.
 */
const executavel = process.env.CHROMIUM_PATH;
const noCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: noCI,
  retries: noCI ? 1 : 0,
  reporter: noCI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    locale: 'pt-BR',
    trace: 'retain-on-failure',
    ...(executavel ? { launchOptions: { executablePath: executavel } } : {}),
  },
  projects: [
    { name: 'celular', use: { ...devices['Pixel 7'], viewport: { width: 360, height: 780 } } },
    { name: 'computador', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    // --host fixo: no Linux do CI, "localhost" pode virar só IPv6 (::1) e o 127.0.0.1 nunca responde.
    command: 'pnpm exec vite build && pnpm exec vite preview --host 127.0.0.1 --port 4173 --strictPort',
    stdout: 'pipe',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !noCI,
    timeout: 120_000,
  },
});
