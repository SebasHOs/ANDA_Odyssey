import { defineConfig } from 'vite';

export default defineConfig({
  server: { port: 5173, open: false },
  build: {
    outDir: 'dist',          // carpeta que publica Firebase Hosting (ver firebase.json)
    sourcemap: false,
    target: 'es2022'
  }
});
