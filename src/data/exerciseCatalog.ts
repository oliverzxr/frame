import data from './exercises.generated.json'
import exerciseMedia from './exercise-media.generated.json'
import type { Exercise } from '../domain/training.ts'

export type MediaResource = {
  id: string; role: 'start' | 'mid' | 'end' | 'hold' | 'demonstration'; kind: 'image/webp' | 'image/png' | 'image/jpeg' | 'image/gif' | 'video/mp4'; src: string; width: number; height: number; view: string
}

export const exerciseCatalog = data as Exercise[]
export const mediaByExercise = exerciseMedia as Record<string, MediaResource[]>
export const exerciseSource = { name: 'Open Exercise Illustrations', license: 'CC0 1.0', url: 'https://github.com/hitmanrepo/open-exercise-illustrations/tree/2786aefa4b36a08faeca8114e0d1eb0af3ef6732' }

const featuredIds = ['bench-press', 'squat', 'lat-pulldown', 'dumbbell-shoulder-press', 'romanian-deadlift', 'seated-cable-row', 'incline-dumbbell-press', 'leg-press', 'lateral-raises', 'leg-extension', 'pull-up', 'dumbbell-row']
const featured = new Map(featuredIds.map((id, i) => [id, i]))
export const sortedExercises = [...exerciseCatalog].sort((a, b) => (featured.get(a.id) ?? 100) - (featured.get(b.id) ?? 100) || a.name.localeCompare(b.name, 'pt-BR'))
const fold = (value: string) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export function matchExercise(exercise: Exercise, query: string) {
  const words = fold(query.trim()).split(/\s+/)
  const terms = fold([exercise.name, exercise.original, ...exercise.aliases].join(' '))
  return words.every(word => terms.includes(word))
}
