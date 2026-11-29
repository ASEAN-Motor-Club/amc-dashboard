import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      {
        extends: './vite.config.ts',
        test: {
          name: 'unit',
          environment: 'node',
          include: ['src/**/*.{test,spec}.{js,ts}'],
          exclude: ['src/**/*.svelte.{test,spec}.{js,ts}', 'src/**/*.integration.{js,ts}'],
        },
      },
      {
        extends: './vite.config.ts',
        test: {
          name: 'comp',
          browser: {
            enabled: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
            headless: true,
          },
          include: ['src/**/*.svelte.{test,spec}.{js,ts}'],
        },
      },
      {
        extends: './vite.config.ts',
        test: {
          name: 'inte',
          environment: 'node',
          include: ['src/**/*.integration.{js,ts}'],
          testTimeout: 45000,
          hookTimeout: 45000,
        },
      },
    ],
  },
});
