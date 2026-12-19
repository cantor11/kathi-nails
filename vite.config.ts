import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          motion: ['motion'],
          engines: ['gsap', 'lenis', 'animejs'],
          router: ['react-router-dom'],
          vendor: ['react-dom', 'react', 'zod'],
        },
      },
    },
  },
});
