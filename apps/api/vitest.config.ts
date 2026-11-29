import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`.
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
    setupFiles: ['reflect-metadata'],
    testTimeout: 30000,
    hookTimeout: 30000,
    env: {
      // Necessário para validar o ConfigModule em testes que carregam o AppModule.
      // Testes unitários não abrem conexão com o banco.
      DATABASE_URL:
        'postgresql://postgres:postgres@localhost:5432/weekly_goals?schema=test',
    },
  },
});
