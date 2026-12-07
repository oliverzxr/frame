import { orderedHistory, validCustom, validDraft, validRoutine, validSession } from '../domain/training.ts'
import type { Exercise, Routine, WorkoutDraft, WorkoutSession } from '../domain/training.ts'
import type { TrainingData, TrainingRepository } from '../services/training.ts'

const prefix = 'frame.training.v1:'
const activeKey = `${prefix}active`
const recentKey = `${prefix}recent`
const sessionKey = (id: string) => `${prefix}session:${id}`
const routineKey = (id: string) => `${prefix}routine:${id}`
const customKey = (id: string) => `${prefix}custom:${id}`
const favoriteKey = (id: string) => `${prefix}favorite:${id}`

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>

export function isTrainingKey(key: string | null) { return key === null || key.startsWith(prefix) }

function parse(value: string | null): unknown {
  try { return value === null ? undefined : JSON.parse(value) } catch { return undefined }
}

export function trainingStore(storage: Store) {
  function readActive(): WorkoutDraft | undefined {
    const draft = parse(storage.getItem(activeKey))
    return validDraft(draft) && !validSession(parse(storage.getItem(sessionKey(draft.id)))) ? draft : undefined
  }

  function read(): TrainingData {
    const routines: Routine[] = [], sessions: WorkoutSession[] = [], custom: Exercise[] = [], favorites: string[] = []
    let unreadable = false
    let active: WorkoutDraft | undefined
    let recent: string[] = []
    try {
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i)
        if (!key?.startsWith(prefix)) continue
        if (key.startsWith(`${prefix}favorite:`)) { favorites.push(key.slice(`${prefix}favorite:`.length)); continue }
        const value = parse(storage.getItem(key))
        if (key === recentKey && Array.isArray(value)) { recent = value.filter((id): id is string => typeof id === 'string').slice(0, 24); continue }
        if (key === activeKey && validDraft(value)) active = value
        else if (validRoutine(value) && key === routineKey(value.id)) routines.push(value)
        else if (validSession(value) && key === sessionKey(value.id)) sessions.push(value)
        else if (validCustom(value) && key === customKey(value.id)) custom.push(value)
        else unreadable = true
      }
    } catch { unreadable = true }
    return {
      routines: routines.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)), sessions: orderedHistory(sessions),
      custom: custom.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')), favorites, recent,
      active: active && sessions.some(session => session.id === active?.id) ? undefined : active, unreadable,
    }
  }

  function requireCurrent(draft: WorkoutDraft) {
    const current = readActive()
    if (!current || current.id !== draft.id || current.revision !== draft.revision) throw new Error('A sessão mudou em outra aba. Os dados mais recentes foram recuperados.')
  }

  return {
    read,
    start(draft: WorkoutDraft) {
      if (!validDraft(draft)) throw new Error('Treino inválido.')
      const stored = storage.getItem(activeKey)
      if (stored !== null && !validDraft(parse(stored))) throw new Error('O rascunho local está ilegível. O valor original foi preservado no navegador.')
      if (readActive()) throw new Error('Já existe um treino em andamento. Retome essa sessão para continuar.')
      storage.setItem(activeKey, JSON.stringify(draft))
    },
    saveDraft(draft: WorkoutDraft) {
      if (!validDraft(draft)) throw new Error('Revise o nome e os valores do treino.')
      requireCurrent(draft)
      const next = { ...draft, revision: draft.revision + 1 }
      storage.setItem(activeKey, JSON.stringify(next))
      return next
    },
    finalize(draft: WorkoutDraft, session: WorkoutSession) {
      if (!validSession(session) || draft.id !== session.id) throw new Error('O treino precisa ter pelo menos uma série concluída.')
      if (validSession(parse(storage.getItem(sessionKey(draft.id))))) return
      requireCurrent(draft)
      storage.setItem(sessionKey(session.id), JSON.stringify(session))
      // A sessão concluída tem precedência mesmo quando o navegador fecha antes desta limpeza.
      try { if (!readActive()) storage.removeItem(activeKey) } catch { /* O histórico já foi gravado. */ }
    },
    discard(draft: WorkoutDraft) { requireCurrent(draft); storage.removeItem(activeKey) },
    saveSession(session: WorkoutSession) {
      if (!validSession(session)) throw new Error('Revise o nome, a duração e as séries concluídas.')
      const previous = parse(storage.getItem(sessionKey(session.id)))
      if (!validSession(previous) || previous.revision !== session.revision) throw new Error('A sessão foi atualizada em outra aba. Reabra o histórico.')
      storage.setItem(sessionKey(session.id), JSON.stringify({ ...session, revision: session.revision + 1 }))
    },
    saveRoutine(routine: Routine, expectedUpdatedAt?: string) {
      if (!validRoutine(routine)) throw new Error('Dê um nome à rotina e revise os exercícios e as prescrições.')
      const key = routineKey(routine.id)
      const previous = parse(storage.getItem(key))
      if (validRoutine(previous) && previous.updatedAt !== expectedUpdatedAt) throw new Error('A rotina foi alterada em outra aba. Feche e reabra o editor.')
      storage.setItem(key, JSON.stringify(routine))
    },
    saveCustom(exercise: Exercise) {
      if (!validCustom(exercise)) throw new Error('Dê um nome válido ao exercício.')
      storage.setItem(customKey(exercise.id), JSON.stringify(exercise))
    },
    favorite(id: string) {
      if (storage.getItem(favoriteKey(id))) storage.removeItem(favoriteKey(id))
      else storage.setItem(favoriteKey(id), '1')
    },
    viewExercise(id: string) {
      const previous = parse(storage.getItem(recentKey))
      const recent = Array.isArray(previous) ? previous.filter(item => typeof item === 'string' && item !== id) : []
      storage.setItem(recentKey, JSON.stringify([id, ...recent].slice(0, 24)))
    },
  } satisfies TrainingRepository
}

export type TrainingStore = ReturnType<typeof trainingStore>
