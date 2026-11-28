import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: '.',
  workers: 1,
  timeout: 90000,
  use: { baseURL: 'http://127.0.0.1:4327', browserName: 'chromium' },
  webServer: [{
    command: 'pnpm --filter nextjs-ssr-example exec next dev --webpack --hostname 127.0.0.1 --port 4327',
    url: 'http://127.0.0.1:4327',
    timeout: 120000,
  }, {
    command: 'pnpm --filter @tokiforge/playground exec vite preview --host 127.0.0.1 --port 4328 --strictPort',
    url: 'http://127.0.0.1:4328',
  }],
});
