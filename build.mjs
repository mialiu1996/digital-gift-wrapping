import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { createServer } from 'node:http'
import { giftPage, original } from './src/gifts.js'
const read = (path) => readFile(path, 'utf8')
const data = async (path, mime) => 'data:' + mime + ';base64,' + (await readFile(path)).toString('base64')
const font = await data('src/scene/vendor/caveat.woff2', 'font/woff2')
const sans = await data(
  'node_modules/@fontsource-variable/nunito-sans/files/nunito-sans-latin-wght-normal.woff2',
  'font/woff2',
)
const tallRoom = await data('src/scene/parlor-tall.jpg', 'image/jpeg')
const room = await data('src/scene/parlor.jpg', 'image/jpeg')
const stationery = await data('src/stationery.webp', 'image/webp')
const meow = await data('src/scene/meow.ogg', 'audio/ogg')
const bundle = async (entry, options = {}) => {
  const result = await build({
    entryPoints: [entry],
    write: false,
    bundle: true,
    minify: true,
    format: 'iife',
    target: 'es2022',
    legalComments: 'inline',
    ...options,
  })
  return result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
}
const licenses = async (paths) =>
  '<!-- ' + (await Promise.all(paths.map(read))).join('\n').replaceAll('--', '–') + ' -->'
const sceneLicenses = await licenses([
  'node_modules/three/LICENSE',
  'src/scene/vendor/caveat-LICENSE.txt',
  'node_modules/@fontsource-variable/nunito-sans/LICENSE',
])
const appLicenses = await licenses([
  'node_modules/react/LICENSE',
  'node_modules/react-dom/LICENSE',
  'node_modules/scheduler/LICENSE',
])
const knit = await data('src/scene/knit.jpg', 'image/jpeg')
const patches = await data('src/scene/patches.webp', 'image/webp')
const sceneCode = await bundle('src/scene/main.js', {
  define: { KNIT_IMAGE: JSON.stringify(knit), PATCHES: JSON.stringify(patches) },
})
const scene =
  (await read('src/scene/index.html'))
    .replaceAll('vendor/caveat.woff2', font)
    .replaceAll('NUNITO_FONT', sans)
    .replaceAll('parlor.jpg', room)
    .replaceAll('parlor-tall.jpg', tallRoom)
    .replaceAll('meow.ogg', meow)
    .replace('<script type="module" src="main.js"></script>', () => '<script>' + sceneCode + '</script>') +
  sceneLicenses
const appCode = await bundle('src/App.jsx', {
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"', SCENE_HTML: JSON.stringify(scene) },
})
const css = (await read('src/styles.css'))
  .replaceAll('PAPER_ART', stationery)
  .replaceAll('CAVEAT_FONT', font)
  .replaceAll('NUNITO_FONT', sans)
const app =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#153a62"><meta name="referrer" content="no-referrer"><meta name="description" content="Send a personal gift in a tiny 3D kitchen, claw machine or Lucky Reels. No sign-in needed."><meta property="og:title" content="Snowpost · A little gift for you"><meta property="og:description" content="Discover a little surprise in your browser."><title>Snowpost · A little gift for you</title><style>' +
  css +
  '</style></head><body><div id="root"></div><script>' +
  appCode +
  '</script></body></html>' +
  appLicenses
await mkdir('dist', { recursive: true })
await writeFile('dist/index.html', app)
if (process.argv.includes('--example')) await writeFile('dist/example.html', giftPage(scene, original))
if (process.argv.includes('--serve')) {
  const server = createServer((req, res) => {
    res.setHeader('content-type', 'text/html; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    read('dist/index.html').then((html) => res.end(html))
  })
  server.listen(8215, '127.0.0.1', () => console.log('http://127.0.0.1:8215/'))
}
