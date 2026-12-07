import { useEffect, useState } from 'react'
import { isTrainingKey, trainingStore } from '../../data/training.ts'
import type { TrainingStore } from '../../data/training.ts'
import type { WorkoutDraft } from '../../domain/training.ts'

const store = trainingStore({
  getItem: key => window.localStorage.getItem(key),
  setItem: (key, val) => window.localStorage.setItem(key, val),
  removeItem: key => window.localStorage.removeItem(key),
  key: index => window.localStorage.key(index),
  get length() { return window.localStorage.length },
})

export function useTraining() {
  const [data, setData] = useState(store.read)
  const [error, setError] = useState('')

  useEffect(() => {
    const update = (event: StorageEvent) => { if (isTrainingKey(event.key)) setData(store.read()) }
    window.addEventListener('storage', update)
    return () => window.removeEventListener('storage', update)
  }, [])

  function report(cause: unknown) {
    setData(store.read())
    setError(cause instanceof DOMException ? 'O navegador não permitiu salvar. Confira o espaço de armazenamento e tente novamente.' : cause instanceof Error ? cause.message : 'Não foi possível salvar.')
    return false
  }

  function change(action: (store: TrainingStore) => void) {
    try {
      action(store)
      setData(store.read())
      setError('')
      return true
    } catch (cause) { return report(cause) }
  }

  function updateDraft(value: WorkoutDraft) {
    try {
      const active = store.saveDraft(value)
      setData(current => ({ ...current, active }))
      setError('')
      return true
    } catch (cause) { return report(cause) }
  }

  return { data, change, updateDraft, error }
}

export type TrainingController = ReturnType<typeof useTraining>
