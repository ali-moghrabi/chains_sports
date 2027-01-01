import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    include: ['test/**/*.spec.ts'],
    // One file after another, because the settings are the same for all of them.
    fileParallelism: false,
    // The tests never touch the real photos: this wins over .env, and products.spec.ts pretends to be Vercel Blob.
    env: {
      BLOB_READ_WRITE_TOKEN: 'vercel_blob_rw_teststore_secret',
      VERCEL_BLOB_API_URL: 'http://127.0.0.1:1',
      VERCEL_BLOB_RETRIES: '0',
      // No email ever leaves: the tests replace the sending, and this password wouldn't work at Gmail.
      GMAIL_USER: 'store@example.com',
      GMAIL_APP_PASSWORD: 'testtesttesttest',
    },
  },
  // Nest reads the types of constructor parameters, which needs decorator metadata.
  oxc: { decorator: { legacy: true, emitDecoratorMetadata: true } },
});
