import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    // Backend DB and test artifacts change constantly during tests; don't let Vite watch them.
    watch: {
      ignored: ['**/server-data/**', '**/test-results/**', '**/playwright-report/**'],
    },
    proxy: {
      '/api': 'http://localhost:3001',
      '/static': 'http://localhost:3001',
    },
  },
});
