import { build } from 'esbuild'
import { cp, mkdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = fileURLToPath(new URL('./', import.meta.url))
const output = join(root, 'dist')
const shared = { absWorkingDir: root, bundle: true, jsx: 'automatic', logLevel: 'warning' }
process.env.NODE_ENV = 'production'
await rm(output, { recursive: true, force: true })
await mkdir(output)
await cp(join(root, '../public'), output, { recursive: true })

// Import the existing layout for its CSS, in the same order as the original site.
const client = await build({
  ...shared,
  stdin: {
    resolveDir: root,
    loader: 'tsx',
    contents: `
      import { hydrateRoot } from 'react-dom/client'
      import '../app/layout'
      import Home from '../app/page'
      hydrateRoot(document.getElementById('app'), <Home />)
    `,
  },
  format: 'esm',
  target: 'es2020',
  define: { 'process.env.NODE_ENV': '"production"' },
  // Resolve shared app imports from this base even if the root also has React installed.
  alias: {
    react: join(root, 'node_modules/react'),
    'react-dom': join(root, 'node_modules/react-dom'),
    'lucide-react': join(root, 'node_modules/lucide-react'),
  },
  external: ['/assets/*', '/fonts/*'],
  minify: true,
  outdir: output,
  entryNames: 'assets/site-[hash]',
  metafile: true,
})
const files = Object.keys(client.metafile.outputs)
function asset(extension) {
  const file = files.find(path => path.endsWith(extension))
  if (!file) throw new Error('Missing Netlify build output for ' + extension)
  return file.slice('dist'.length)
}

// Render the actual homepage at build time. Rates and requests stay on the server.
const renderer = join(output, '.render.mjs')
try {
  await build({
    ...shared,
    stdin: {
      resolveDir: root,
      loader: 'tsx',
      contents: `
        import { renderToString } from 'react-dom/server'
        import { metadata } from '../app/layout'
        import Home from '../app/page'
        export function render(css, js) {
          return '<!doctype html>' + renderToString(
            <html lang="en">
              <head>
                <meta charSet="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <title>{metadata.title}</title>
                <meta name="description" content={metadata.description} />
                <link rel="icon" href={metadata.icons.icon} />
                <link rel="stylesheet" href={css} />
              </head>
              <body>
                <div id="app"><Home /></div>
                <noscript>Enable JavaScript to try the demos, see current prices and send a project request.</noscript>
                <script type="module" src={js}></script>
              </body>
            </html>
          )
        }
      `,
    },
    platform: 'node',
    packages: 'external',
    format: 'esm',
    loader: { '.css': 'empty' },
    outfile: renderer,
  })
  const { render } = await import(pathToFileURL(renderer).href)
  await writeFile(join(output, 'index.html'), render(asset('.css'), asset('.js')))
} finally {
  await rm(renderer, { force: true })
}
