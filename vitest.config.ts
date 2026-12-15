import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['packages/*/test/**/*.test.ts', 'apps/web/src/**/*.test.{ts,tsx}'],
    environment: 'node',
    // Os testes de propriedade rodam milhares de casos; o padrão de 5 s é curto no CI.
    testTimeout: 30_000,
  },
});
