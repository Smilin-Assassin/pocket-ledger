import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'

// The React version is built into ../next and served at .../pocket-ledger/next/ beside the old app.
const mock = process.env.PL_MOCK === '1'
const mockDir = fileURLToPath(new URL('../tests/mockfb/', import.meta.url))
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  resolve: { alias: {
    '@': fileURLToPath(new URL('./src', import.meta.url)),
    // Test builds only: the same stand-in Firebase the old app's tests use.
    ...(mock ? {
      'firebase/app': mockDir + 'firebase-app.js', 'firebase/auth': mockDir + 'firebase-auth.js',
      'firebase/firestore': mockDir + 'firebase-firestore.js', 'firebase/functions': mockDir + 'firebase-functions.js',
    } : {}),
  } },
  build: { outDir: mock ? '/tmp/next-mock' : '../next', emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 900 },
})
