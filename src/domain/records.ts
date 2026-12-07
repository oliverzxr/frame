export type Day = `${number}-${number}-${number}`

export const muscleGroups = ['Peito', 'Costas', 'Quadríceps', 'Posteriores', 'Ombros', 'Braços', 'Panturrilhas', 'Glúteos', 'Abdômen', 'Adutores', 'Tibiais', 'Pescoço'] as const
export type Muscle = (typeof muscleGroups)[number]

export type Macros = { protein: number; carbs: number; fat: number }
type RecordBase = { id: string; day: Day; occurredAt: string }

export type EntryInput =
  | { kind: 'weight'; kg: number }
  | { kind: 'meal'; name: string; macros: Macros }
  | { kind: 'sleep'; minutes: number }
  | { kind: 'workout'; name: string; minutes: number; sets: Partial<Record<Muscle, number>>; volumeKg?: number; notes?: string }

type WithRecordBase<T> = T extends EntryInput ? T & RecordBase : never
export type Entry = WithRecordBase<EntryInput>
export type EntryKind = EntryInput['kind']

export type DailyTargets = { macros: Macros; sleepMinutes: number; workoutsPerWeek: number }
export type PlannedWorkout = { id: string; day: Day; title: string; minutes?: number; exercises: string[]; routineId?: string }
export type DashboardSource = {
  day: Day
  entries: readonly Entry[]
  targets?: DailyTargets
  planned?: PlannedWorkout
  upcoming?: readonly PlannedWorkout[]
}

export function dayKey(date: Date): Day {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` as Day
}

export function shiftDay(day: Day, delta: number): Day {
  const date = new Date(`${day}T12:00:00Z`)
  date.setUTCDate(date.getUTCDate() + delta)
  return date.toISOString().slice(0, 10) as Day
}

export function dayLabel(day: Day, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat('pt-BR', { ...options, timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`))
}

export function weekDays(day: Day): Day[] {
  const weekday = new Date(`${day}T12:00:00Z`).getUTCDay()
  const first = shiftDay(day, -((weekday + 6) % 7))
  return Array.from({ length: 7 }, (_, i) => shiftDay(first, i))
}

export function calories({ protein, carbs, fat }: Macros): number {
  return Math.round(((protein + carbs) * 4 + fat * 9) * 100) / 100
}

export function duration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (!hours) return `${rest} min`
  if (!rest) return `${hours} h`
  return `${hours} h ${String(rest).padStart(2, '0')} min`
}

const finiteBetween = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const validName = (value: unknown) => typeof value === 'string' && value.trim().length > 0 && value.length <= 60
const wholeBetween = (value: unknown, min: number, max: number) => finiteBetween(value, min, max) && Number.isInteger(value)

export function validInput(value: unknown): value is EntryInput {
  if (!object(value)) return false
  switch (value.kind) {
    case 'weight': return finiteBetween(value.kg, 20, 500)
    case 'meal': {
      const macros = value.macros
      return validName(value.name) && object(macros) && finiteBetween(macros.protein, 0, 500) &&
        finiteBetween(macros.carbs, 0, 500) && finiteBetween(macros.fat, 0, 500) &&
        macros.protein + macros.carbs + macros.fat > 0
    }
    case 'sleep': return wholeBetween(value.minutes, 1, 1440)
    case 'workout': return validName(value.name) && wholeBetween(value.minutes, 1, 720) && object(value.sets) &&
      (value.volumeKg === undefined || finiteBetween(value.volumeKg, 0, Number.MAX_SAFE_INTEGER)) &&
      (value.notes === undefined || typeof value.notes === 'string' && value.notes.length <= 1000) &&
      Object.entries(value.sets).every(([group, sets]) => muscleGroups.some(muscle => muscle === group) && wholeBetween(sets, 1, 9999))
    default: return false
  }
}

export function validEntry(value: unknown): value is Entry {
  return object(value) && typeof value.id === 'string' && value.id.length > 0 &&
    typeof value.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.day) &&
    Number.isFinite(Date.parse(`${value.day}T12:00:00Z`)) && shiftDay(value.day as Day, 0) === value.day &&
    typeof value.occurredAt === 'string' && Number.isFinite(Date.parse(value.occurredAt)) && validInput(value)
}

export function makeEntry(input: EntryInput, id: string, date: Date): Entry {
  if (!validInput(input)) throw new RangeError('Dados do registro inválidos.')
  return { ...input, id, day: dayKey(date), occurredAt: date.toISOString() }
}
