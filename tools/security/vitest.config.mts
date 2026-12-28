import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@gitroom/nestjs-libraries': resolve('libraries/nestjs-libraries/src'),
      '@gitroom/helpers': resolve('libraries/helpers/src'),
    },
  },
  test: {
    include: ['tools/security/*.test.mjs'],
    unstubGlobals: true,
    unstubEnvs: true,
    maxWorkers: 1,
  },
});
