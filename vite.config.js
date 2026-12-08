import { defineConfig, loadEnv } from 'vite';

export default defineConfig(async ({ command, mode, isPreview }) => ({
  plugins: command === 'serve' || isPreview
    ? [(await import('./server/local.js')).pilotApi(loadEnv(mode,process.cwd(),''),isPreview ? 'preview' : mode)]
    : [],
  server: { port: 5173, open: false, fs: { deny: [
    '.env','.env.*','*.{crt,pem}','**/.git/**','**/.dev.vars*','**/.anda-local/**',
    '**/.wrangler/**','**/.worker/**','**/server/**','**/tests/**'
  ] } },
  build: {
    outDir: 'dist',          // carpeta que publica Firebase Hosting (ver firebase.json)
    sourcemap: false,
    target: ['es2022', 'safari16']
  }
}));
