import assert from 'node:assert/strict'
import { test } from 'node:test'
import { accents, defaultPreferences, parsePreferences } from '../src/config/preferences.ts'
import { demoDay, demoSource } from '../src/data/demo.ts'
import { journalKey, localJournal, preferencesKey, readPreferences, writePreferences } from '../src/data/local.ts'
import { getDashboard } from '../src/domain/dashboard.ts'
import { monthGrid, shiftMonth, workoutCalendar } from '../src/domain/consistency.ts'
import type { Workout } from '../src/domain/consistency.ts'
import type { Day } from '../src/domain/records.ts'
import { calories, dayKey, duration, makeEntry, validEntry, validInput, weekDays } from '../src/domain/records.ts'

function memoryStorage() {
  const data = new Map<string, string>()
  return {
    get length() { return data.size },
    key: (index: number) => [...data.keys()][index] ?? null,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value) },
  }
}

test('a demonstração usa registros válidos e metas coerentes', () => {
  assert.ok(demoSource.entries.every(validEntry))
  const view = getDashboard(demoSource, 7)
  assert.equal(view.latestWeight?.kg, 78.3)
  assert.equal(Number(view.delta?.toFixed(1)), -.7)
  assert.equal(view.weight.length, 7)
  assert.equal(view.workouts.length, 3)
  assert.equal(view.totalSets, 59)
  assert.equal(view.volume[0].muscle, 'Costas')
  assert.equal(view.sleepAverage, 441)
  assert.equal(view.lastSleep?.minutes, 459)
  assert.equal(calories(view.macros!), 1834)
  assert.equal(calories(view.targets!.macros), 2400)
  assert.ok(view.planned!.day > view.day)
  assert.ok(getDashboard(demoSource, 30).weight.length > view.weight.length)
})

test('ausência de dados não inventa medidas ou metas', () => {
  const view = getDashboard({ day: demoDay, entries: [] }, 7)
  assert.equal(view.macros, undefined)
  assert.equal(view.targets, undefined)
  assert.equal(view.latestWeight, undefined)
  assert.equal(view.lastSleep, undefined)
  assert.equal(view.totalSets, 0)
  assert.equal(view.activity.length, 0)
  assert.ok(view.sleepDays.every(item => item.minutes === undefined))
})

test('pesagens usam o último registro de cada dia e ignoram registros futuros', () => {
  const makeWeight = (id: string, elapsed: string, kg: number) => makeEntry({ kind: 'weight', kg }, id, new Date(elapsed))
  const entries = [makeWeight('last', '2026-12-06T10:00:00', 78), makeWeight('before', '2026-12-06T08:00:00', 79), makeWeight('later', '2026-12-07T08:00:00', 81)]
  const view = getDashboard({ day: demoDay, entries }, 7)
  assert.deepEqual(view.weight.map(point => point.kg), [78])
  assert.equal(view.delta, undefined)
  assert.equal(view.activity.length, 2)
})

test('a semana começa na segunda e atravessa a virada do ano', () => {
  assert.deepEqual(weekDays('2027-01-01'), ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
  assert.equal(dayKey(new Date(2026, 11, 6, 23, 58)), demoDay)
  assert.equal(duration(459), '7 h 39 min')
})

test('calendário mensal mantém as colunas de segunda a domingo e respeita meses bissextos', () => {
  assert.equal(shiftMonth('2026-12-31', 1), '2027-01-01')
  assert.equal(shiftMonth('2027-01-31', -1), '2026-12-01')
  const weeks = monthGrid('2024-02-01')
  assert.deepEqual(weeks[0], [null, null, null, '2024-02-01', '2024-02-02', '2024-02-03', '2024-02-04'])
  assert.deepEqual(weeks.at(-1), ['2024-02-26', '2024-02-27', '2024-02-28', '2024-02-29', null, null, null])
  assert.equal(monthGrid('2026-11-01').length, 6)
})

test('calendário agrupa sessões por dia e calcula sequências diante de lacunas e viradas', () => {
  const days: Day[] = ['2027-01-05', '2026-12-16', '2026-12-23', '2027-01-05', '2026-12-30', '2027-02-02']
  const workouts: Workout[] = days.map((day, index) => ({
    id: String(index), kind: 'workout', name: 'Treino', day, occurredAt: `${day}T12:00:00Z`, minutes: 30, sets: {},
  }))
  const pendingWeek = workoutCalendar(workouts, '2027-01-11')
  assert.equal(pendingWeek.byDay.get('2027-01-05')?.length, 2)
  assert.equal(pendingWeek.byDay.has('2027-02-02'), false)
  assert.equal(pendingWeek.firstMonth, '2026-12-01')
  assert.equal(pendingWeek.current, 4)
  const interrupted = workoutCalendar(workouts, '2027-01-18')
  assert.equal(interrupted.current, 0)
  assert.equal(interrupted.best, 4)
  const restarted = workoutCalendar(workouts, '2027-02-02')
  assert.equal(restarted.current, 1)
  assert.equal(restarted.best, 4)
  assert.deepEqual(workoutCalendar([], '2027-01-18'), { byDay: new Map(), firstMonth: '2027-01-01', current: 0, best: 0 })
})

test('validação rejeita tipos, quantidades inválidas e datas que não existem', () => {
  assert.equal(validInput({ kind: 'sleep', minutes: 1450 }), false)
  assert.equal(validInput({ kind: 'sleep', minutes: 10.2 }), false)
  assert.equal(validInput({ kind: 'weight', kg: Infinity }), false)
  assert.equal(validInput({ kind: 'workout', name: 'Teste', minutes: 40, sets: { Desconhecido: 1 } }), false)
  assert.equal(validInput({ kind: 'meal', name: 'Teste', macros: { carbs: 0, protein: 0, fat: 0 } }), false)
  assert.equal(validEntry({ ...demoSource.entries[0], day: '2026-02-31' }), false)
  assert.equal(calories({ carbs: 0.1, protein: 0, fat: 0 }), 0.4)
})

test('preferências se recuperam de JSON e valores inválidos', () => {
  const storage = memoryStorage()
  assert.deepEqual(readPreferences(storage), defaultPreferences)
  storage.setItem(preferencesKey, '{invalid JSON')
  assert.deepEqual(readPreferences(storage), defaultPreferences)
  assert.deepEqual(parsePreferences({ accent: 'invalid', mode: 'invalid', name: 3, onboarded: null }), defaultPreferences)
  const value = { accent: 'blue', body: 'female', mode: 'personal', name: 'Pat', onboarded: true } as const
  assert.equal(parsePreferences({ accent: 'blue' }).body, 'male')
  writePreferences(storage, value)
  assert.deepEqual(readPreferences(storage), value)
})

test('o diário preserva registros de chaves antigas e grava novos IDs de forma idempotente', () => {
  const storage = memoryStorage()
  const entry = makeEntry({ kind: 'weight', kg: 72.1 }, 'old', new Date(2026, 11, 6))
  const another = makeEntry({ kind: 'sleep', minutes: 460 }, 'new', new Date(2026, 11, 6))
  storage.setItem(journalKey, JSON.stringify([entry, { kind: 'weight', kg: -3 }]))
  const journal = localJournal(storage)
  journal.append(entry)
  journal.append(another)
  journal.append(another)
  assert.deepEqual(journal.list(), [entry, another])
  assert.equal(storage.length, 2)
  assert.equal(localJournal(memoryStorage()).list().length, 0)
})

test('as seis cores mantêm contraste AA como texto e como fundo do botão', () => {
  const lum = (hex: string) => hex.match(/\w\w/g)!.reduce((sum, pair, i) => {
    const value = parseInt(pair, 16) / 255
    return sum + [0.2126, 0.7152, 0.0722][i] * (value <= 0.04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4)
  }, 0)
  const ratio = (a: string, b: string) => (lum(a) + .05) / (lum(b) + .05)
  for (const accent of accents) {
    assert.ok(ratio(accent.color, '#111307') >= 4.5, accent.name)
    assert.ok(ratio(accent.color, '#242427') >= 4.5, accent.name)
  }
})
