const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  workers: 1,
  timeout: 120_000,
  testDir: './tests/e2e',
  testMatch: '**/*.spec.js',
  use: {
    baseURL: 'http://127.0.0.1:4173',
    serviceWorkers: 'block'
  },
  webServer: {
    command: 'node tests/e2e/static-server.js',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 10_000
  }
});
