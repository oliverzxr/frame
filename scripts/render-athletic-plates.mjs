import { writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const output = new URL('../models/experimental/', import.meta.url)
const browser = await chromium.launch({
  channel: 'chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  await page.goto(process.argv[2] ?? 'http://127.0.0.1:5173/')
  const files = await page.evaluate(async () => {
    const { createAnatomyScene } = await import('/src/ui/anatomy/scene.ts')
    const { plateKeys } = await import('/src/ui/anatomy/groups.ts')
    const output = []
    for (const body of ['male', 'female']) {
      const canvas = document.createElement('canvas')
      const scene = await createAnatomyScene(canvas, undefined, { body, capture: true, strict: true })
      for (const [width, height, torso] of [[650, 616, true], [492, 700, false]]) {
        scene.resize(width, height)
        for (const side of ['front', 'back']) {
          const name = `${body}-${torso ? '' : 'full-'}${side}`
          scene.setView(side, torso)
          scene.appearance({ accent: '#d0f43c', volume: [] })
          scene.render()
          output.push([name, canvas.toDataURL('image/webp', .92)])
          for (const [muscle, key] of Object.entries(plateKeys)) {
            output.push([`${name}-${key}`, scene.maskImage(muscle)])
          }
        }
      }
      scene.dispose()
    }
    return output
  })
  await Promise.all(files.map(([name, uri]) => writeFile(new URL(`${name}.webp`, output), Buffer.from(uri.split(',')[1], 'base64'))))
  console.log(`${files.length} pranchas e máscaras geradas em models/experimental.`)
} finally {
  await browser.close()
}
