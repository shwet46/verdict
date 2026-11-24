import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  envDir: resolve(__dirname, '../..'),
});
