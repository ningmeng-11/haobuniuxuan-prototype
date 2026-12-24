#!/usr/bin/env node
/**
 * 生成单文件静态 HTML 原型：04-其他文件/07-单文件HTML/index.html
 * 用法：node scripts/build-single-html.mjs [--no-build]
 * - 默认先执行 01-买家前台 的 vite build（不跑 tsc，因还原文件含 @ts-nocheck）
 * - 将 JS/CSS/SVG 全部内联进单个 index.html，不依赖外部 assets
 * - 同时输出 200.html（SPA 回退）与 _redirects/_headers
 */
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const front = resolve(root, '03-前端原型/01-买家前台')
const dist = resolve(front, 'dist')
const publicDir = resolve(root, '04-其他文件/06-公网HTML')
const outDir = resolve(root, '04-其他文件/07-单文件HTML')
const skipBuild = process.argv.includes('--no-build')

if (!skipBuild) {
  const vite = resolve(front, 'node_modules/.bin/vite')
  if (!existsSync(vite)) throw new Error('缺少 vite，请先在 03-前端原型/01-买家前台 执行 npm install')
  console.log('[build] vite build ...')
  execFileSync(vite, ['build'], { cwd: front, stdio: 'inherit' })
}

const indexHtml = await readFile(resolve(dist, 'index.html'), 'utf8')
const jsPath = indexHtml.match(/src="([^"]+\.js)"/)?.[1]
const cssPath = indexHtml.match(/href="([^"]+\.css)"/)?.[1]
if (!jsPath || !cssPath) throw new Error('dist/index.html 未找到入口 JS/CSS')

let js = await readFile(resolve(dist, jsPath.replace(/^\//, '')), 'utf8')
const css = await readFile(resolve(dist, cssPath.replace(/^\//, '')), 'utf8')

// 将 public 下的 SVG 引用内联为 data URL，确保单文件不依赖外部资源。
for (const name of (await readdir(dist)).filter(file => file.endsWith('.svg'))) {
  const raw = await readFile(resolve(dist, name), 'utf8')
  const dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(raw)
  js = js.split('"/' + name + '"').join(JSON.stringify(dataUrl))
}
js = js.replace(/<\/script/gi, '<\\/script')

const entrySource = await readFile(resolve(publicDir, 'entry.html'), 'utf8')
const routeToFile = new Map()
const filenameOfPath = (path) => path === '/' ? 'index.html' : path.replace(/^\/+/, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/-+$/, '') + '.html'
const registerRoute = (href, prefer = false) => {
  const [path, query = ''] = href.split('?')
  if (!path.startsWith('/')) return
  const existed = routeToFile.get(path)
  if (existed && !prefer) return
  routeToFile.set(path, { file: filenameOfPath(path), route: path + (query ? '?' + query : '') })
}
registerRoute('/', true)
for (const match of entrySource.matchAll(/href="(\/[^"]*)"/g)) registerRoute(match[1])

const bootstrapFor = (defRoute) => '<script>window.__HB_PURE_HTML__=true;'
  + '(function(){var def=' + JSON.stringify(defRoute) + ',p=location.pathname,h=location.protocol==="http:"||location.protocol==="https:";'
  + 'if(!location.hash){if(h&&!/\\.html$/.test(p)&&!/\\/$/.test(p)&&p!=="/"&&p!=="/200.html"&&p!=="/404.html"&&p!=="/entry.html"&&p!=="/%E5%85%A5%E5%8F%A3.html"){try{history.replaceState({},"","/#"+p+location.search)}catch(e){}}else{try{history.replaceState({},"","#"+def)}catch(e){location.hash=def}}}'
  + '})();</script>'
const buildHtml = (defRoute) => indexHtml
  .replace(/<script[^>]*src="[^"]+\.js"[^>]*><\/script>/, () => bootstrapFor(defRoute) + '<script type="module">' + js + '</script>')
  .replace(/<link[^>]*href="[^"]+\.css"[^>]*>/, () => '<style>' + css + '</style>')
  .replace(/<script>if \("serviceWorker"[\s\S]*?<\/script>/i, '')
  .replace(/^<!doctype html>/i, '<!doctype html><meta charset="utf-8">')

await rm(outDir, { recursive: true, force: true })
await mkdir(outDir, { recursive: true })
for (const info of routeToFile.values()) {
  await writeFile(resolve(outDir, info.file), buildHtml(info.route))
}
const html = buildHtml('/')
await writeFile(resolve(outDir, '200.html'), html)
await writeFile(resolve(outDir, '404.html'), html)

for (const name of ['_redirects', '_headers', 'vercel.json']) {
  const source = resolve(publicDir, name)
  if (existsSync(source)) await copyFile(source, resolve(outDir, name))
}
// 入口页：每个一级入口指向独立 HTML 文件，并保留 hash 路由参数。
const linkHref = (href) => {
  const [path, query = ''] = href.split('?')
  const info = routeToFile.get(path)
  if (!info) return href
  return info.file + '#' + path + (query ? '?' + query : '')
}
for (const name of ['entry.html', '入口.html']) {
  const source = resolve(publicDir, name)
  if (!existsSync(source)) continue
  const entry = (await readFile(source, 'utf8'))
    .replace(/href="(\/[^"]*)"/g, (_, href) => 'href="' + linkHref(href) + '"')
    .replace(/<script>\s*\(function\(\)\{var v=[\s\S]*?<\/script>/i, '')
    .replace(/<script>if \("serviceWorker"[\s\S]*?<\/script>/i, '')
    .replace(/页面需通过 HTTP 访问，直接双击 HTML 文件不会加载路由。/g, '入口页与单文件原型均可直接打开，无需本地服务。')
  await writeFile(resolve(outDir, name), entry)
}

// 清理旧版 Service Worker 缓存，避免访问者继续看到多文件旧版本。
const sw = `/* 单文件原型：清理旧版离线缓存并自注销 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map(key => caches.delete(key)));
    await self.registration.unregister();
  })());
});
`
await writeFile(resolve(outDir, 'sw.js'), sw)

console.log('[ok] 单文件 HTML 已生成')
console.log('     output:', resolve(outDir, 'index.html'))
console.log('     size:', (Buffer.byteLength(html) / 1024 / 1024).toFixed(2) + ' MB')
