import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { globals: true, include: ['test/**/*.spec.ts'] },
  // Nest reads the types of constructor parameters, which needs decorator metadata.
  oxc: { decorator: { legacy: true, emitDecoratorMetadata: true } },
});
