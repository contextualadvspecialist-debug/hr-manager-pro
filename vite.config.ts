
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig(({ mode }) => {
  // Fix: Cast process to any to avoid "Property 'cwd' does not exist on type 'Process'" error in some environments
  const env = loadEnv(mode, (process as any).cwd(), '');

  return {
    base: './',
    plugins: [react()],
    resolve: {
      alias: {
        // Fix: Use path.resolve('./') instead of __dirname which might not be defined in some TS configurations
        '@': path.resolve('./'),
      },
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
    }
  };
});
