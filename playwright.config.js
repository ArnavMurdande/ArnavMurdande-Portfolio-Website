import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  workers: 2,
  timeout: 35000,
  use: {
    baseURL: 'http://localhost:4177',
    reducedMotion: 'reduce',
    viewport: { width: 1366, height: 800 },
  },
  webServer: {
    command: 'npm run preview -- --strictPort',
    url: 'http://localhost:4177',
    reuseExistingServer: false,
  },
  reporter: 'list',
  outputDir: process.env.TEMP ? process.env.TEMP + '/am-portfolio-check' : './test-results',
})
