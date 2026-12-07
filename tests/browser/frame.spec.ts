import { expect, test } from '@playwright/test'
import axe from 'axe-core'
import { accents } from '../../src/config/preferences.ts'

const viewports = [[375, 812], [390, 844], [768, 1024], [1280, 800], [1440, 900], [1920, 1080]]

for (const [width, height] of viewports) {
  test(`painel em ${width} × ${height}`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
    page.on('response', response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`) })
    await page.setViewportSize({ width, height })
    expect((await page.goto('/'))?.status()).toBe(200)
    await expect(page.getByRole('heading', { name: 'Olá, Alex.' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Volume muscular' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await expect(page.getByRole('button', { name: 'Explorar em 3D' })).toBeVisible()
    expect(await page.locator('.anatomy-hero').evaluate(element => {
      const box = element.getBoundingClientRect()
      const controls = element.querySelector('.hero-controls')!.getBoundingClientRect()
      return controls.bottom <= box.bottom && controls.right <= box.right
    })).toBe(true)
    if (width <= 920) await expect(page.getByRole('navigation', { name: 'Navegação móvel' })).toBeVisible()
    else await expect(page.getByRole('navigation', { name: 'Navegação principal' })).toBeVisible()
    expect(errors).toEqual([])
  })
}

test('períodos, navegação por teclado, sono e mapa muscular respondem', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '30 dias' }).click()
  await expect(page.getByRole('button', { name: '30 dias' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Variação em 30 dias', { exact: false })).toBeVisible()
  const chart = page.getByRole('group', { name: /Gráfico de peso/ })
  await chart.focus()
  await page.keyboard.press('ArrowLeft')
  await expect(chart.getByText('78,1 kg')).toBeVisible()
  await page.getByRole('button', { name: 'Costas 14 séries' }).click()
  await expect(page.getByRole('group', { name: 'Vista do mapa muscular' }).getByRole('button', { name: 'Costas' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: /2 de dez., 7 h 54 min/ }).click()
  await expect(page.getByRole('region', { name: 'Sono', exact: true }).getByText('7 h 54 min', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Ver treino planejado' }).click()
  await expect(page.getByRole('dialog').getByText('Supino inclinado')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Ver treino planejado' })).toBeFocused()
})

test('os seis destaques mudam no painel e a escolha persiste', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Personalizar aparência' }).click()
  for (const accent of accents) {
    await page.getByRole('radio', { name: accent.name, exact: true }).check()
    await expect(page.locator('.app')).toHaveAttribute('data-accent', accent.id)
    expect(await page.locator('.app').evaluate(element => getComputedStyle(element).getPropertyValue('--accent').trim())).toBe(accent.color)
  }
  await page.getByRole('button', { name: 'Concluir' }).click()
  await page.reload()
  await expect(page.locator('.app')).toHaveAttribute('data-accent', 'mono')
  await page.getByRole('link', { name: 'Configurações' }).click()
  await expect(page.getByRole('radio', { name: 'Monochrome' })).toBeChecked()
})

test('onboarding aceita nome e cor, abre painel vazio e restaura escolhas após recarga', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Configurar meu painel' }).click()
  await page.getByRole('textbox', { name: /Como podemos chamar você/ }).fill('Pat')
  await page.getByRole('radio', { name: 'Violet' }).check()
  await expect(page.locator('.app')).toHaveAttribute('data-accent', 'violet')
  await page.getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('radio', { name: /Meus registros/ }).check()
  await page.getByRole('button', { name: 'Abrir painel' }).click()
  await expect(page.getByRole('heading', { name: 'Seu primeiro registro' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Olá, Pat.' })).toBeVisible()
  await expect(page.locator('.weight-chart')).toHaveCount(0)
  await expect(page.locator('.nutrition-ring')).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Olá, Pat.' })).toBeVisible()
  await expect(page.locator('.app')).toHaveAttribute('data-accent', 'violet')
})

test('a navegação móvel registra peso, refeição, sono e treino sem misturar a demonstração', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Navegação móvel' })
  const dialog = page.getByRole('dialog')
  async function record(kind: RegExp) {
    await nav.getByRole('button', { name: 'Registrar' }).click()
    await dialog.getByRole('button', { name: kind }).click()
  }
  await record(/^Peso/)
  await dialog.getByLabel('Peso (kg)').fill('72.4')
  await dialog.getByRole('button', { name: 'Salvar registro' }).click()
  await expect(page.getByRole('region', { name: 'Tendência de peso' })).toContainText('72,4')

  await record(/^Refeição/)
  await dialog.getByLabel('Nome da refeição').fill('Café')
  await dialog.getByLabel('Proteína (g)').fill('25')
  await dialog.getByLabel('Carboidratos (g)').fill('40')
  await dialog.getByLabel('Gordura (g)').fill('10')
  await dialog.getByRole('button', { name: 'Salvar registro' }).click()
  await expect(page.getByRole('region', { name: 'Nutrição' })).toContainText('350')

  await record(/^Sono/)
  await dialog.getByLabel('Horas', { exact: true }).fill('7')
  await dialog.getByLabel('Minutos adicionais').fill('30')
  await dialog.getByRole('button', { name: 'Salvar registro' }).click()
  await expect(page.getByRole('region', { name: 'Sono', exact: true })).toContainText('7 h 30 min')

  await record(/^Treino/)
  await dialog.getByLabel('Nome do treino').fill('Treino local')
  await dialog.getByLabel('Duração (min)').fill('50')
  await dialog.getByText('Séries diretas por grupo', { exact: false }).click()
  await dialog.getByLabel('Peito', { exact: true }).fill('4')
  await dialog.getByRole('button', { name: 'Salvar registro' }).click()
  await expect(page.getByRole('button', { name: 'Peito 4 séries' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('region', { name: 'Atividade recente' })).toContainText('Treino local')

  await nav.getByRole('button', { name: 'Mais' }).click()
  await dialog.getByRole('link', { name: 'Configurações' }).click()
  await page.getByRole('radio', { name: /^Demonstração/ }).check()
  await nav.getByRole('link', { name: 'Início' }).click()
  await expect(page.getByRole('region', { name: 'Tendência de peso' })).toContainText('78,3')
  await expect(page.getByRole('region', { name: 'Atividade recente' })).not.toContainText('Treino local')
})

test('axe não encontra violações no painel nem no seletor de cor', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  await page.addScriptTag({ content: axe.source })
  const run = () => page.evaluate(async () => {
    const result = await (window as typeof window & { axe: typeof axe }).axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } })
    return result.violations.map(({ id, nodes }) => ({ id, elements: nodes.map(node => node.target.join(' ')) }))
  })
  expect(await run()).toEqual([])
  await page.getByRole('button', { name: 'Personalizar aparência' }).click()
  expect(await run()).toEqual([])
})

test('o manifesto serve ícones e a aba aberta aceita registros sem rede', async ({ page, context, request }) => {
  const manifest = await request.get('/manifest.webmanifest')
  expect(manifest.ok()).toBe(true)
  const { display, icons } = await manifest.json()
  expect(display).toBe('standalone')
  expect(icons.map((icon: { sizes: string }) => icon.sizes)).toEqual(['192x192', '512x512'])
  for (const icon of icons) {
    const response = await request.get(icon.src)
    expect(response.ok()).toBe(true)
    expect(response.headers()['content-type']).toContain('image/png')
  }

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Olá, Alex.' })).toBeVisible()
  await context.setOffline(true)
  await page.getByRole('navigation', { name: 'Navegação móvel' }).getByRole('button', { name: 'Registrar' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: /^Sono/ }).click()
  await dialog.getByLabel('Horas', { exact: true }).fill('8')
  await dialog.getByRole('button', { name: 'Salvar registro' }).click()
  await expect(page.getByRole('region', { name: 'Sono', exact: true })).toContainText('8 h 00 min')
  await context.setOffline(false)
  await page.reload()
  await expect(page.getByRole('region', { name: 'Sono', exact: true })).toContainText('8 h 00 min')
})
