import { build } from 'esbuild'
import { isBuiltin } from 'node:module'
import { fileURLToPath } from 'node:url'

// The browser build must never supply shims for the SDK's Node credential providers.
// Bundle all modules (including lazy providers) into a single Lambda entry point.
const result = await build({
  absWorkingDir: fileURLToPath(new URL('../', import.meta.url)),
  entryPoints: ['src/index.ts'],
  outfile: 'dist/index.mjs',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  banner: { js: "import { createRequire as nodeRequire } from 'node:module'; const require = nodeRequire(import.meta.url);" },
  minify: true,
  metafile: true,
})

const [entry] = Object.values(result.metafile.outputs)
for (const dependency of entry.imports) {
  if (!isBuiltin(dependency.path)) throw new Error('Unbundled dependency: ' + dependency.path)
}
for (const pkg of ['@aws-sdk/client-dynamodb', '@aws-sdk/lib-dynamodb']) {
  if (!Object.keys(entry.inputs).some(path => path.includes('/' + pkg + '/'))) throw new Error('Missing ' + pkg)
}
console.log('Node.js 22 Lambda with bundled DynamoDB SDK:', entry.bytes, 'bytes')
