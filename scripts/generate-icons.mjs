/**
 * Playwright를 이용해 icon.svg에서 PWA/Apple 아이콘 PNG를 생성합니다.
 * 실행: node scripts/generate-icons.mjs
 */
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const publicDir = path.resolve(__dirname, '../public')

const ICONS = [
  { name: 'pwa-192', size: 192 },
  { name: 'pwa-512', size: 512 },
  { name: 'apple-touch-icon', size: 180 },
  { name: 'pwa-maskable-512', size: 512, maskable: true },
]

const svgContent = fs.readFileSync(path.join(publicDir, 'icon.svg'), 'utf8')

const browser = await chromium.launch()
const page = await browser.newPage()

for (const { name, size, maskable } of ICONS) {
  // maskable 아이콘은 테두리 여백 없이 꽉 채운 디자인
  const svgForRender = maskable
    ? svgContent.replace('rx="96"', 'rx="0"')
    : svgContent

  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<style>
  html, body { margin: 0; padding: 0; background: transparent; width: ${size}px; height: ${size}px; overflow: hidden; }
  svg { display: block; }
</style>
</head>
<body>${svgForRender}</body>
</html>`

  await page.setViewportSize({ width: size, height: size })
  await page.setContent(html)
  await page.waitForLoadState('load')

  const buffer = await page.screenshot({
    clip: { x: 0, y: 0, width: size, height: size },
    type: 'png',
    omitBackground: false,
  })

  const outPath = path.join(publicDir, `${name}.png`)
  fs.writeFileSync(outPath, buffer)
  console.log(`✅ ${name}.png (${size}x${size})`)
}

await browser.close()
console.log('\nPWA 아이콘 생성 완료!')
