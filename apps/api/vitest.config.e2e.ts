import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    testTimeout: 30000,
    hookTimeout: 30000,
    fileParallelism: false,
    env: {
      AUTO_CLOSE_WEEKS: 'false',
      DATABASE_URL:
        'postgresql://postgres:postgres@localhost:5432/weekly_goals?schema=test',
    },
  },
});
