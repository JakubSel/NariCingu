import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base path => works on GitHub Pages in any subdirectory.
export default defineConfig({
  base: './',
  plugins: [react()],
});
