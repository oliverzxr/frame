import type { Muscle } from '../../domain/records.ts'

export const athleticRegions = [
  ['Peitoral superior', 'Peito'], ['Peitoral', 'Peito'],
  ['Deltoide anterior', 'Ombros'], ['Deltoide lateral', 'Ombros'], ['Deltoide posterior', 'Ombros'],
  ['Bíceps', 'Braços'], ['Tríceps', 'Braços'], ['Antebraço', 'Braços'],
  ['Trapézio', 'Costas'], ['Dorsal', 'Costas'], ['Meio das costas', 'Costas'], ['Lombar', 'Costas'],
  ['Abdômen', 'Abdômen'], ['Oblíquos', 'Abdômen'],
  ['Glúteo', 'Glúteos'], ['Quadríceps', 'Quadríceps'], ['Posterior da coxa', 'Posteriores'],
  ['Adutores', 'Adutores'], ['Panturrilha', 'Panturrilhas'], ['Região tibial', 'Tibiais'],
] as const satisfies readonly (readonly [string, Muscle])[]

export function getAthleticRegion(region: number) {
  return athleticRegions[region - 1]
}
