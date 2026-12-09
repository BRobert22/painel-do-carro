import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts'],
    setupFiles: ['src/db/test-setup.ts'],
    // Testes de banco compartilham o mesmo Postgres de teste.
    fileParallelism: false,
  },
})
