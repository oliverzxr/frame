import { shiftDay, weekDays } from './records.ts'
import type { Day, Entry } from './records.ts'

export type Workout = Extract<Entry, { kind: 'workout' }>

export function monthStart(day: Day): Day {
  return `${day.slice(0, 7)}-01` as Day
}

export function shiftMonth(day: Day, offset: number): Day {
  const date = new Date(`${monthStart(day)}T12:00:00Z`)
  date.setUTCMonth(date.getUTCMonth() + offset)
  return date.toISOString().slice(0, 10) as Day
}

export function monthGrid(day: Day): (Day | null)[][] {
  const first = monthStart(day)
  const last = shiftDay(shiftMonth(first, 1), -1)
  const weeks: (Day | null)[][] = []
  for (let monday = weekDays(first)[0]; monday <= last; monday = shiftDay(monday, 7)) {
    weeks.push(weekDays(monday).map(date => date >= first && date <= last ? date : null))
  }
  return weeks
}

export function workoutCalendar(workouts: readonly Workout[], today: Day) {
  const byDay = new Map<Day, Workout[]>()
  for (const workout of workouts) {
    if (workout.day > today) continue
    const sessions = byDay.get(workout.day)
    if (sessions) sessions.push(workout)
    else byDay.set(workout.day, [workout])
  }

  const days = [...byDay.keys()].sort()
  const weeks = [...new Set(days.map(day => weekDays(day)[0]))]
  let previous: Day | undefined
  let run = 0
  let best = 0
  for (const week of weeks) {
    run = previous && shiftDay(previous, 7) === week ? run + 1 : 1
    best = Math.max(best, run)
    previous = week
  }

  // Leave the previous streak active while the current week is still open.
  const thisWeek = weekDays(today)[0]
  const current = previous && previous >= shiftDay(thisWeek, -7) ? run : 0
  return { byDay, firstMonth: monthStart(days[0] ?? today), current, best }
}
