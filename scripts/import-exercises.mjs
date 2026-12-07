import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'

const revision = '2786aefa4b36a08faeca8114e0d1eb0af3ef6732'
const input = process.argv[2]
if (!input) throw new Error('Uso: node scripts/import-exercises.mjs <clone de open-exercise-illustrations>')
const source = resolve(input)
const head = execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
if (head !== revision || execFileSync('git', ['-C', source, 'status', '--porcelain'], { encoding: 'utf8' }).trim()) throw new Error('Use o commit verificado e uma árvore de origem limpa.')

const upstream = JSON.parse(await readFile(resolve(source, 'exercises.json'), 'utf8'))
const translations = new Map((await readFile(new URL('./exercise-names-pt.tsv', import.meta.url), 'utf8')).trim().split(/\r?\n/).map(line => line.split('\t')))
const ids = new Set(upstream.exercises.map(item => item.id))
if (ids.size !== 415 || upstream.exercises.length !== ids.size || upstream.variants.length !== 44) throw new Error('Quantidade ou identificador inesperado.')
for (const id of translations.keys()) if (!ids.has(id)) throw new Error(`Tradução sem exercício correspondente: ${id}`)

const equipment = new Set(upstream.equipment.map(item => typeof item === 'string' ? item : item.id))
const muscles = new Set('chest shoulders triceps biceps forearms lats back traps lower_back core obliques glutes quads hamstrings calves tibialis neck adductors'.split(' '))
const media = {}
const entries = []
const assets = []
const publicDir = resolve('public/media/exercises')

for (const row of upstream.exercises) {
  if (!/^[a-z0-9-]+$/.test(row.id) || !row.name || !Number.isInteger(row.width) || !Number.isInteger(row.height) || row.width <= 0 || row.height <= 0) throw new Error(`Metadados inválidos: ${row.id}`)
  if (row.equipment.some(key => !equipment.has(key)) || [...row.muscles.primary, ...row.muscles.secondary, ...(row.muscles.alsoTargets ?? [])].some(key => !muscles.has(key))) throw new Error(`Associação não reconhecida: ${row.id}`)

  const frames = []
  for (const position of row.frames) {
    if (!['start', 'mid', 'end', 'hold'].includes(position)) throw new Error(`Posição não reconhecida: ${position}`)
    const relative = `${row.id}/${position}.webp`
    if (row.images[position] !== `images/${relative}`) throw new Error(`Associação de mídia incorreta: ${row.id}`)
    const bytes = await readFile(resolve(source, row.images[position]))
    if (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP' || bytes.readUInt32LE(4) + 8 !== bytes.length) throw new Error(`WebP inválido: ${relative}`)
    frames.push({ id: `${row.id}:${position}`, role: position, kind: 'image/webp', src: `/media/exercises/${relative}`, width: row.width, height: row.height, view: row.view })
    assets.push([resolve(source, row.images[position]), resolve(publicDir, relative)])
  }
  if (!frames.length || new Set(frames.map(frame => frame.role)).size !== frames.length) throw new Error(`Quadros inválidos: ${row.id}`)
  media[row.id] = frames

  const aliases = upstream.variants.filter(item => item.imageOf === row.id && !item.difference && !item.muscles && !item.equipment).map(item => item.name)
  entries.push({ id: row.id, name: translations.get(row.id) ?? row.name, original: row.name, aliases: [...new Set([...row.aliases, ...aliases])],
    equipment: row.equipment.length ? row.equipment : ['bodyweight'], primary: row.muscles.primary, secondary: row.muscles.secondary,
    alsoTargets: row.muscles.alsoTargets, category: row.category, pattern: row.movementPattern, unilateral: row.unilateral, view: row.view, source: 'oei' })
}

if (assets.length !== 796 || upstream.variants.some(variant => !ids.has(variant.imageOf))) throw new Error('Arquivos ou referências de variantes inconsistentes.')
for (const [from, to] of assets) { await mkdir(dirname(to), { recursive: true }); await copyFile(from, to) }
await copyFile(resolve(source, 'LICENSE'), resolve(publicDir, 'CC0.txt'))
const emit = async (file, value) => writeFile(file, `${JSON.stringify(value)}\n`)
await emit('src/data/exercises.generated.json', entries)
await emit('src/data/exercise-media.generated.json', media)
console.log(`${entries.length} exercícios, ${assets.length} WebP, ${translations.size} títulos em pt-BR, ${equipment.size} equipamentos de origem.`)
