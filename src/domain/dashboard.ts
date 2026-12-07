import { muscleGroups, shiftDay, weekDays } from './records.ts'
import type { DashboardSource, Day, Entry, Macros, Muscle } from './records.ts'
import { workoutCalendar } from './consistency.ts'

export type WeightPoint = { day: Day; kg: number }
type Workout = Extract<Entry, { kind: 'workout' }>
type Sleep = Extract<Entry, { kind: 'sleep' }>

function latestPerDay<T extends Entry>(entries: readonly T[]): T[] {
  const byDay = new Map<Day, T>()
  for (const entry of entries) if (!byDay.has(entry.day)) byDay.set(entry.day, entry)
  return [...byDay.values()].reverse()
}

export function getDashboard({ day, entries, targets, planned, upcoming }: DashboardSource, range: 7 | 30) {
  const newestFirst = entries.filter(entry => entry.day <= day)
    .sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt))
  const windowStart = shiftDay(day, 1 - range)
  const weightAll = latestPerDay(newestFirst.filter(entry => entry.kind === 'weight'))
  const weight = weightAll.filter(entry => entry.day >= windowStart)
  const delta = weight.length > 1 ? weight.at(-1)!.kg - weight[0].kg : undefined

  const meals = newestFirst.filter(entry => entry.kind === 'meal').filter(entry => entry.day === day)
  const macros = meals.length ? meals.reduce<Macros>((sum, { macros: item }) => ({
    protein: sum.protein + item.protein, carbs: sum.carbs + item.carbs, fat: sum.fat + item.fat,
  }), { protein: 0, carbs: 0, fat: 0 }) : undefined

  const lastSeven = Array.from({ length: 7 }, (_, i) => shiftDay(day, i - 6))
  const sleepAll = newestFirst.filter(entry => entry.kind === 'sleep')
  const sleepByDay = new Map<Day, Sleep>(latestPerDay(sleepAll).map(entry => [entry.day, entry]))
  const sleepDays = lastSeven.map(date => ({ day: date, minutes: sleepByDay.get(date)?.minutes }))
  const durations = sleepDays.flatMap(item => item.minutes === undefined ? [] : [item.minutes])
  const sleepAverage = durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : undefined

  const week = weekDays(day)
  const workoutHistory = newestFirst.filter((entry): entry is Workout => entry.kind === 'workout')
  const workouts = workoutHistory.filter(workout => workout.day >= week[0])
  const calendar = workoutCalendar(workoutHistory, day)
  const volume = muscleGroups.map(muscle => ({ muscle, sets: workouts.reduce((sum, item) => sum + (item.sets[muscle] ?? 0), 0) }))
    .sort((a, b) => b.sets - a.sets)

  return {
    day, windowStart, weight, latestWeight: weightAll.at(-1), delta, macros,
    sleepDays, sleepAverage, lastSleep: sleepAll[0], workouts, calendar, volume,
    totalSets: volume.reduce((sum, item) => sum + item.sets, 0),
    activity: newestFirst.slice(0, 4), targets, planned: planned && planned.day >= day ? planned : undefined,
    upcoming: (upcoming ?? (planned ? [planned] : [])).filter(item => item.day >= day).slice(0, 3),
  }
}

export type MuscleVolume = { muscle: Muscle; sets: number }[]
export type DashboardView = ReturnType<typeof getDashboard>
