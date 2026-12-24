import { defineConfig } from '@playwright/test'

// E2E runs against the demo bundle served by FastAPI (README › Chạy demo). Uses the system Chrome if present.
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  // The first screen waits for all six layers, which takes longer while several browsers share the machine.
  expect: { timeout: 10_000 },
  webServer: process.env.E2E_BASE_URL ? undefined : {
    command: 'cd ../backend && .venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --log-level warning',
    url: 'http://127.0.0.1:8000/api/v1/meta',
    reuseExistingServer: true,
    timeout: 30000,
    stderr: 'ignore',
  },
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://127.0.0.1:8000',
    viewport: { width: 1366, height: 768 },
    launchOptions: {
      executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome',
      args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
    },
  },
  reporter: [['list']],
})
