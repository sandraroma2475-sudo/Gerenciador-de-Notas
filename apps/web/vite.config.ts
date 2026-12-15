import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    // No desenvolvimento, /api vai para a API em Go (mesma origem, sem CORS).
    // 127.0.0.1 e não "localhost": no Windows, localhost pode resolver para ::1 (IPv6).
    proxy: { '/api': 'http://127.0.0.1:8080' },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
  },
});
