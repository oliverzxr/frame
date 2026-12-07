import { dayKey, muscleGroups, shiftDay } from './records.ts'
import type { Day, Entry, Muscle, PlannedWorkout } from './records.ts'

export const equipmentNames: Record<string, string> = {
  bodyweight: 'Peso corporal', 'ab-wheel': 'Roda abdominal', anchor: 'Ponto de ancoragem', backpack: 'Mochila', band: 'Elástico', barbell: 'Barra', 'battle-ropes': 'Corda naval', bench: 'Banco', cable: 'Cabo', 'captains-chair': 'Cadeira romana', 'cardio-machine': 'Aparelho de cardio', 'decline-bench': 'Banco declinado', doorway: 'Batente', dumbbell: 'Halter', 'ez-bar': 'Barra EZ', 'foam-roller': 'Rolo de liberação', 'glute-ham-developer': 'Banco GHD', 'incline-bench': 'Banco inclinado', 'jump-rope': 'Corda de pular', kettlebell: 'Kettlebell', landmine: 'Landmine', machine: 'Máquina', 'medicine-ball': 'Medicine ball', 'mini-band': 'Miniband', 'parallel-bars': 'Barras paralelas', parallettes: 'Barras baixas', plate: 'Anilha', 'plyo-box': 'Caixa pliométrica', post: 'Suporte', 'preacher-bench': 'Banco Scott', 'pull-up-bar': 'Barra fixa', 'roman-chair': 'Banco romano', 'smith-machine': 'Smith', 'squat-rack': 'Rack', 'stability-ball': 'Bola suíça', step: 'Step', 'suspension-trainer': 'Fita de suspensão', table: 'Mesa', towel: 'Toalha', 'trap-bar': 'Barra hexagonal', wall: 'Parede', 'wrist-roller': 'Rolo de punho',
}

export const sourceMuscles: Record<string, Muscle> = {
  chest: 'Peito', shoulders: 'Ombros', triceps: 'Braços', biceps: 'Braços', forearms: 'Braços', lats: 'Costas', back: 'Costas', traps: 'Costas', lower_back: 'Costas', core: 'Abdômen', obliques: 'Abdômen', glutes: 'Glúteos', quads: 'Quadríceps', hamstrings: 'Posteriores', calves: 'Panturrilhas', tibialis: 'Tibiais', neck: 'Pescoço', adductors: 'Adutores',
}

export const detailedMuscles: Record<string, string> = {
  chest: 'Peitorais', shoulders: 'Deltoides', triceps: 'Tríceps', biceps: 'Bíceps', forearms: 'Antebraços', lats: 'Grande dorsal', back: 'Costas médias e superiores', traps: 'Trapézio', lower_back: 'Lombar', core: 'Abdômen', obliques: 'Oblíquos', glutes: 'Glúteos', quads: 'Quadríceps', hamstrings: 'Posteriores da coxa', calves: 'Panturrilhas', tibialis: 'Tibial anterior', neck: 'Pescoço', adductors: 'Adutores',
}

export type Exercise = {
  id: string; name: string; original: string; aliases: string[]; equipment: string[]
  primary: string[]; secondary: string[]; alsoTargets?: string[]; instructions?: string[]; notes?: string
  category?: string; pattern?: string; unilateral?: boolean; view?: string; source: 'oei' | 'custom'
}

export type ExerciseSnapshot = Pick<Exercise, 'id' | 'name' | 'primary' | 'secondary'>
export type Prescription = { count: number; min: number; max: number; rir: number; rest: number; notes: string }
export type RoutineLine = { id: string; exercise: ExerciseSnapshot; prescription: Prescription }
export type Routine = { id: string; name: string; weekdays: number[]; notes: string; lines: RoutineLine[]; updatedAt: string }
export type WorkoutSet = { id: string; kind: 'work' | 'warmup'; load: number | null; reps: number | null; rir: number | null; done: boolean }
export type WorkoutLine = RoutineLine & { sets: WorkoutSet[] }
export type WorkoutDraft = { id: string; name: string; routineId?: string; notes: string; startedAt: string; restUntil?: number; lines: WorkoutLine[]; revision: number }
export type WorkoutSession = Omit<WorkoutDraft, 'restUntil'> & { day: Day; endedAt: string; seconds: number }

export const defaultPrescription: Prescription = { count: 3, min: 8, max: 12, rir: 2, rest: 90, notes: '' }
export const weekNames = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

const itemId = () => crypto.randomUUID()
const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)
const string = (value: unknown, max = 1000): value is string => typeof value === 'string' && value.length <= max
const identifier = (value: unknown): value is string => typeof value === 'string' && /^[a-z\d][\w-]{0,99}$/i.test(value)
const label = (value: unknown) => typeof value === 'string' && value.trim().length > 0 && value.length <= 100
const fixedDate = (value: unknown) => typeof value === 'string' && Number.isFinite(Date.parse(value))
const finite = (value: unknown, min: number, max: number): value is number => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
const integer = (value: unknown, min: number, max: number) => finite(value, min, max) && Number.isInteger(value)
const strings = (value: unknown): value is string[] => Array.isArray(value) && value.length <= 100 && value.every(item => string(item, 100))
const strongDay = (value: unknown): value is Day => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && fixedDate(`${value}T12:00:00Z`) && shiftDay(value as Day, 0) === value
const distinctIds = (values: { id: string }[]) => new Set(values.map(value => value.id)).size === values.length

export function validSnapshot(value: unknown): value is ExerciseSnapshot {
  return object(value) && identifier(value.id) && label(value.name) && strings(value.primary) && strings(value.secondary)
}

export function validCustom(value: unknown): value is Exercise {
  if (!object(value) || !validSnapshot(value)) return false
  const row = value as unknown as Record<string, unknown>
  return value.id.startsWith('custom-') && row.source === 'custom' && label(row.original) && strings(row.aliases) && strings(row.equipment) &&
    (row.notes === undefined || string(row.notes)) && (row.instructions === undefined || strings(row.instructions))
}

export function validPrescription(value: unknown): value is Prescription {
  return object(value) && integer(value.count, 1, 20) && finite(value.min, 1, 999) && integer(value.min, 1, 999) &&
    integer(value.max, value.min, 999) && integer(value.rir, 0, 10) && integer(value.rest, 0, 900) && string(value.notes)
}

function validLine(value: unknown): value is RoutineLine {
  return object(value) && identifier(value.id) && validSnapshot(value.exercise) && validPrescription(value.prescription)
}

export function validRoutine(value: unknown): value is Routine {
  return object(value) && identifier(value.id) && label(value.name) && string(value.notes) && fixedDate(value.updatedAt) &&
    Array.isArray(value.weekdays) && value.weekdays.length <= 7 && new Set(value.weekdays).size === value.weekdays.length && value.weekdays.every(day => integer(day, 0, 6)) &&
    Array.isArray(value.lines) && value.lines.length > 0 && value.lines.length <= 40 && value.lines.every(validLine) && distinctIds(value.lines)
}

function validSet(value: unknown): value is WorkoutSet {
  return object(value) && identifier(value.id) && (value.kind === 'work' || value.kind === 'warmup') && typeof value.done === 'boolean' &&
    (value.load === null || finite(value.load, 0, 2000)) && (value.reps === null || integer(value.reps, 1, 999)) &&
    (value.rir === null || integer(value.rir, 0, 10)) && (!value.done || (value.load !== null && value.reps !== null))
}

function validWorkoutLine(value: unknown): value is WorkoutLine {
  if (!object(value)) return false
  const sets = value.sets
  return validLine(value) && Array.isArray(sets) && sets.length <= 50 && sets.every(validSet) && distinctIds(sets)
}

export function validDraft(value: unknown): value is WorkoutDraft {
  return object(value) && identifier(value.id) && label(value.name) && fixedDate(value.startedAt) && string(value.notes) &&
    (value.routineId === undefined || identifier(value.routineId)) && (value.restUntil === undefined || finite(value.restUntil, 0, Number.MAX_SAFE_INTEGER)) &&
    integer(value.revision, 0, Number.MAX_SAFE_INTEGER) && Array.isArray(value.lines) && value.lines.length <= 40 && value.lines.every(validWorkoutLine) && distinctIds(value.lines)
}

export function validSession(value: unknown): value is WorkoutSession {
  if (!object(value)) return false
  const { day, endedAt, seconds } = value
  return validDraft(value) && strongDay(day) && typeof endedAt === 'string' && fixedDate(endedAt) && Date.parse(endedAt) >= Date.parse(value.startedAt) &&
    integer(seconds, 0, 604800) && value.lines.length > 0 && value.lines.every(line => line.sets.length > 0 && line.sets.every(set => set.done))
}

export function snapshot(exercise: Exercise): ExerciseSnapshot {
  const { id, name, primary, secondary } = exercise
  return { id, name, primary, secondary }
}

export function newRoutineLine(exercise: Exercise): RoutineLine {
  return { id: itemId(), exercise: snapshot(exercise), prescription: { ...defaultPrescription } }
}

export function newSet(kind: WorkoutSet['kind'] = 'work'): WorkoutSet {
  return { id: itemId(), kind, load: null, reps: null, rir: null, done: false }
}

export function workoutLine(line: RoutineLine): WorkoutLine {
  return { ...line, sets: Array.from({ length: line.prescription.count }, () => newSet()) }
}

export function beginWorkout(routine?: Routine, date = new Date()): WorkoutDraft {
  return { id: itemId(), name: routine?.name ?? 'Treino livre', routineId: routine?.id, notes: routine?.notes ?? '', startedAt: date.toISOString(), lines: routine?.lines.map(workoutLine) ?? [], revision: 0 }
}

export function sessionFromDraft(draft: WorkoutDraft, now = new Date()): WorkoutSession | undefined {
  const endedAt = new Date(Math.max(now.getTime(), Date.parse(draft.startedAt)))
  const lines = draft.lines.map(line => ({ ...line, sets: line.sets.filter(set => set.done) })).filter(line => line.sets.length)
  if (!lines.length) return undefined
  const session = { ...draft, restUntil: undefined, lines, endedAt: endedAt.toISOString(), day: dayKey(endedAt), seconds: Math.min(604800, Math.floor((endedAt.getTime() - Date.parse(draft.startedAt)) / 1000)) }
  return validSession(session) ? session : undefined
}

export function moveLine<T>(rows: T[], index: number, offset: -1 | 1): T[] {
  const to = index + offset
  if (index < 0 || index >= rows.length || to < 0 || to >= rows.length) return rows
  const next = rows.slice()
  ;[next[index], next[to]] = [next[to], next[index]]
  return next
}

export function orderedHistory(sessions: readonly WorkoutSession[]) {
  return [...sessions].sort((a, b) => Date.parse(b.endedAt) - Date.parse(a.endedAt))
}

export function previousSets(sessions: readonly WorkoutSession[], exerciseId: string) {
  const session = orderedHistory(sessions).find(item => item.lines.some(line => line.exercise.id === exerciseId))
  return session?.lines.filter(line => line.exercise.id === exerciseId).flatMap(line => line.sets) ?? []
}

export function loadVolume(lines: readonly WorkoutLine[]) {
  return Math.round(lines.reduce((total, line) => total + line.sets.reduce((sum, set) => sum + (set.done && set.kind === 'work' ? (set.load ?? 0) * (set.reps ?? 0) : 0), 0), 0) * 100) / 100
}

export function exerciseProgress(sessions: readonly WorkoutSession[], exerciseId: string) {
  return orderedHistory(sessions).reverse().flatMap(session => {
    const sets = session.lines.filter(line => line.exercise.id === exerciseId).flatMap(line => line.sets.filter(set => set.done && set.kind === 'work'))
    if (!sets.length) return []
    return [{ day: session.day, id: session.id, load: Math.max(...sets.map(set => set.load ?? 0)), reps: Math.max(...sets.map(set => set.reps ?? 0)) }]
  })
}

function broadGroups(keys: string[]) {
  return new Set(keys.flatMap(key => sourceMuscles[key] ? [sourceMuscles[key]] : []))
}

export function trainingVolume(sessions: readonly WorkoutSession[]) {
  const byGroup = new Map<Muscle, { direct: number; indirect: number; days: Set<Day> }>()
  for (const session of sessions) for (const line of session.lines) {
    const count = line.sets.filter(set => set.done && set.kind === 'work').length
    if (!count) continue
    const direct = broadGroups(line.exercise.primary)
    const indirect = broadGroups(line.exercise.secondary)
    for (const muscle of new Set([...direct, ...indirect])) {
      const row = byGroup.get(muscle) ?? { direct: 0, indirect: 0, days: new Set<Day>() }
      row[direct.has(muscle) ? 'direct' : 'indirect'] += count
      row.days.add(session.day)
      byGroup.set(muscle, row)
    }
  }
  return muscleGroups.flatMap(muscle => {
    const row = byGroup.get(muscle)
    return row ? [{ muscle, direct: row.direct, indirect: row.indirect, fractional: row.direct + row.indirect * .5, frequency: row.days.size }] : []
  }).sort((a, b) => b.fractional - a.fractional)
}

export function sessionSummary(session: WorkoutSession): Extract<Entry, { kind: 'workout' }> {
  const sets = Object.fromEntries(trainingVolume([session]).filter(row => row.direct).map(row => [row.muscle, row.direct]))
  return {
    kind: 'workout', id: session.id, name: session.name, day: session.day, occurredAt: session.endedAt,
    minutes: Math.max(1, Math.round(session.seconds / 60)), sets, volumeKg: loadVolume(session.lines), notes: session.notes.trim() || undefined,
  }
}

export function upcomingRoutines(day: Day, routines: readonly Routine[], sessions: readonly WorkoutSession[] = []): PlannedWorkout[] {
  const upcoming: PlannedWorkout[] = []
  const completed = new Set(sessions.map(session => `${session.routineId}:${session.day}`))
  for (let offset = 0; offset < 7; offset++) {
    const next = shiftDay(day, offset)
    const weekday = (new Date(`${next}T12:00:00Z`).getUTCDay() + 6) % 7
    for (const routine of routines) {
      if (!routine.weekdays.includes(weekday) || completed.has(`${routine.id}:${next}`)) continue
      upcoming.push({ id: `${routine.id}-${next}`, day: next, title: routine.name, exercises: routine.lines.map(line => line.exercise.name), routineId: routine.id })
      if (upcoming.length === 3) return upcoming
    }
  }
  return upcoming
}
