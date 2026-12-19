import { build } from 'vite'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
await build({
  root, configFile: false, envDir: false, publicDir: false,
  build: {
    target: 'node22',
    outDir: 'dist',
    lib: { entry: 'src/index.ts', formats: ['es'], fileName: () => 'index.mjs' },
    minify: false,
    sourcemap: false,
  },
})
