import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// One script and one stylesheet with fixed names, so the command can embed them in the page.
export default defineConfig({
  plugins: [react()],
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    lib: {
      entry: 'src/main.jsx',
      formats: ['iife'],
      name: 'AidlcDashboard',
      fileName: () => 'app.js',
    },
    cssCodeSplit: false,
    rollupOptions: { output: { assetFileNames: 'app.[ext]' } },
    outDir: 'dist',
    emptyOutDir: true,
    minify: true,
  },
});
