import type { Muscle } from '../../domain/records.ts'

export const atlasGroups: Record<string, Muscle> = {
  abdominals: 'Abdômen', obliques: 'Abdômen', adductors: 'Adutores', biceps: 'Braços', triceps: 'Braços', forearms: 'Braços',
  calves: 'Panturrilhas', chest: 'Peito', 'front-shoulders': 'Ombros', 'rear-shoulders': 'Ombros', glutes: 'Glúteos',
  hamstrings: 'Posteriores', lats: 'Costas', lowerback: 'Costas', traps: 'Costas', 'traps-middle': 'Costas', quads: 'Quadríceps', tibialis: 'Tibiais',
}

export const plateKeys: Partial<Record<Muscle, string>> = {
  'Peito': 'peito', 'Costas': 'costas', 'Quadríceps': 'quadriceps', 'Posteriores': 'posteriores', 'Ombros': 'ombros', 'Braços': 'bracos',
  'Panturrilhas': 'panturrilhas', 'Glúteos': 'gluteos', 'Abdômen': 'abdomen', 'Adutores': 'adutores', 'Tibiais': 'tibiais',
}

export const rearGroups = new Set<Muscle>(['Costas', 'Posteriores', 'Glúteos', 'Panturrilhas'])
export const frontGroups = new Set<Muscle>(['Peito', 'Quadríceps', 'Tibiais', 'Abdômen', 'Adutores'])
export type AnatomySide = 'front' | 'back'
