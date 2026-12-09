import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base path => works on GitHub Pages in any subdirectory.
export default defineConfig({
  base: './',
  plugins: [react()],
  // build date, sent with „Nahlásiť problém“
  define: { __APP_VERSION__: JSON.stringify(new Date().toISOString().slice(0, 10)) },
});
