import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Relative base makes the app work on both GitHub Pages subpaths and Vercel/Netlify roots
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
