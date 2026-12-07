import type { Exercise, Routine, WorkoutDraft, WorkoutSession } from '../domain/training.ts'

export type TrainingData = { routines: Routine[]; sessions: WorkoutSession[]; custom: Exercise[]; favorites: string[]; recent: string[]; active?: WorkoutDraft; unreadable: boolean }

export interface TrainingRepository {
  read(): TrainingData
  saveRoutine(routine: Routine, expectedUpdatedAt?: string): void
  start(draft: WorkoutDraft): void
  saveDraft(draft: WorkoutDraft): WorkoutDraft
  finalize(draft: WorkoutDraft, session: WorkoutSession): void
  discard(draft: WorkoutDraft): void
  saveSession(session: WorkoutSession): void
  saveCustom(exercise: Exercise): void
  favorite(exerciseId: string): void
  viewExercise(exerciseId: string): void
}
