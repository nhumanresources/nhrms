import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';

// Built into /resume-builder at the repo root, which the static host serves as-is.
export default defineConfig({
  base: '/resume-builder/',
  envDir: path.resolve(__dirname, '../..'),
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(__dirname, './app') } },
  server: { host: '127.0.0.1', port: 8090 },
  build: {
    outDir: path.resolve(__dirname, '../../resume-builder'),
    emptyOutDir: true,
    chunkSizeWarningLimit: 1500,
  },
  test: { include: ['app/**/__tests__/**/*.test.ts'] },
});
