import type { DashboardSource, Day, Entry } from '../domain/records.ts'

export interface LocalJournal {
  list(): Entry[]
  append(entry: Entry): void
}

export interface DashboardReader {
  read(input: { day: Day; subjectId: string }): Promise<DashboardSource>
}

export type ExerciseMedia = {
  assetId: string
  exerciseId: string
  kind: 'image/gif' | 'image/webp' | 'video/mp4' | 'video/webm'
  alt: string
  width: number
  height: number
  license: { sourceUrl: string; proofRef: string; attribution?: string }
}
