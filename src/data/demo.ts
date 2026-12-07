import { shiftDay } from '../domain/records.ts'
import type { DashboardSource, Day, Entry, EntryInput } from '../domain/records.ts'

export const demoDay: Day = '2026-12-06'
export const demoName = 'Alex'

function sample(day: Day, time: string, input: EntryInput): Entry {
  return { ...input, id: `demo-${input.kind}-${day}-${time}`, day, occurredAt: `${day}T${time}:00-03:00` }
}

const weights = [80.3, 80.1, 79.7, 79.9, 79.5, 79.4, 79.6, 79.2, 79.0, 78.7, 78.95, 78.42, 78.5, 78.12, 78.3]
const dates = [-28, -26, -24, -21, -18, -15, -12, -9, -6, -5, -4, -3, -2, -1, 0]
const upper = { id: 'demo-upper-a', day: '2026-12-07', title: 'Superiores A', minutes: 55, exercises: ['Supino inclinado', 'Remada curvada', 'Desenvolvimento sentado', 'Puxada neutra', 'Elevação lateral'] } as const

export const demoSource: DashboardSource = {
  day: demoDay,
  targets: { macros: { protein: 160, carbs: 260, fat: 80 }, sleepMinutes: 480, workoutsPerWeek: 4 },
  planned: { ...upper, exercises: [...upper.exercises] },
  upcoming: [{ ...upper, exercises: [...upper.exercises] }, { id: 'demo-lower-a', day: '2026-12-09', title: 'Inferiores A', minutes: 51, exercises: ['Agachamento livre', 'Levantamento terra romeno', 'Cadeira extensora', 'Panturrilha sentada'] }],
  entries: [
    ...weights.map((kg, i) => sample(shiftDay(demoDay, dates[i]), '07:15', { kind: 'weight', kg })),
    ...[448, 399, 474, 431, 463, 416, 459].map((minutes, i) => sample(shiftDay(demoDay, i - 6), '07:00', { kind: 'sleep', minutes })),
    sample(demoDay, '08:10', { kind: 'meal', name: 'Café da manhã', macros: { protein: 39, carbs: 63, fat: 18 } }),
    sample(demoDay, '12:42', { kind: 'meal', name: 'Almoço', macros: { protein: 63, carbs: 91, fat: 24 } }),
    sample(demoDay, '15:26', { kind: 'meal', name: 'Lanche', macros: { protein: 30, carbs: 60, fat: 8 } }),
    ...(['2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30'] as const).map((day, i) =>
      sample(day, '18:22', { kind: 'workout', name: 'Superiores A', minutes: 52 + i, volumeKg: 5060 + i * 130, sets: { Peito: 6, Costas: 5, Ombros: 4, Braços: 3 } })),
    ...(['2026-11-11', '2026-11-18', '2026-11-25', '2026-12-02'] as const).map((day, i) =>
      sample(day, '18:08', { kind: 'workout', name: 'Inferiores A', minutes: 54 - i, volumeKg: 7180 + i * 170, sets: { Quadríceps: 10, Posteriores: 8, Panturrilhas: 4 } })),
    sample('2026-12-04', '17:54', { kind: 'workout', name: 'Superiores B', minutes: 56, volumeKg: 5860, notes: 'Uma repetição a mais na última série de remada.', sets: { Peito: 6, Costas: 9, Ombros: 2, Braços: 2 } }),
  ],
}
