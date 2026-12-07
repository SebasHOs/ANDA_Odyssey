import { defineConfig } from 'vite';

// El paquete de la API queda fuera de dist, que solo contiene archivos públicos.
export default defineConfig({
  publicDir:false,
  build:{ outDir:'.worker', target:'es2022', minify:false,
    lib:{ entry:'server/worker.js', formats:['es'], fileName:() => 'worker.mjs' } }
});
