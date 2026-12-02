import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { SERVER_PORT, WEB_PORT } from './config.js';

const api = `http://127.0.0.1:${SERVER_PORT}`;

export default defineConfig({
  plugins: [react()],
  server: {
    host: 'localhost',
    port: WEB_PORT,
    strictPort: true,
    // start.bat sets OPEN_BROWSER=1 so the host window opens once the server is ready.
    open: process.env.OPEN_BROWSER === '1' ? '/' : false,
    proxy: {
      '/api': api,
      '/images': api,
    },
    watch: {
      // Saving a game or uploading an image should not reload the page.
      ignored: ['**/games/**', '**/images/**'],
    },
  },
});
