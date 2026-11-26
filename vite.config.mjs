import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@verdict/core': path.resolve(__dirname, './packages/core/src'),
      '@verdict/ui/tokens.css': path.resolve(__dirname, './packages/ui/tokens.css'),
      '@verdict/ui': path.resolve(__dirname, './packages/ui/src'),
    },
    dedupe: ['react', 'react-dom', 'firebase'],
  },
  build: {
    target: 'esnext',
    sourcemap: true,
  },
});
