import { defaultPreferences, parsePreferences } from '../config/preferences.ts'
import type { Preferences } from '../config/preferences.ts'
import { validEntry } from '../domain/records.ts'
import type { LocalJournal } from '../services/ports.ts'

export const preferencesKey = 'frame.preferences.v1'
export const journalKey = 'frame.journal.v1'
const entryPrefix = `${journalKey}:`

type StoragePort = Pick<Storage, 'getItem' | 'setItem'>
type JournalStorage = StoragePort & Pick<Storage, 'key' | 'length'>

function parse(raw: string | null): unknown {
  try { return raw === null ? undefined : JSON.parse(raw) } catch { return undefined }
}

export function readPreferences(storage: StoragePort): Preferences {
  try { return parsePreferences(parse(storage.getItem(preferencesKey))) } catch { return defaultPreferences }
}

export function writePreferences(storage: StoragePort, value: Preferences): void {
  storage.setItem(preferencesKey, JSON.stringify(value))
}

function readJournal(raw: string | null) {
  const value = parse(raw)
  return Array.isArray(value) ? value.filter(validEntry) : []
}

export function isJournalKey(key: string | null) {
  return key === null || key === journalKey || key.startsWith(entryPrefix)
}

export function localJournal(storage: JournalStorage): LocalJournal {
  return {
    list() {
      try {
        const entries = new Map(readJournal(storage.getItem(journalKey)).map(entry => [entry.id, entry]))
        for (let i = 0; i < storage.length; i++) {
          const key = storage.key(i)
          if (!key?.startsWith(entryPrefix)) continue
          const entry = parse(storage.getItem(key))
          if (validEntry(entry)) entries.set(entry.id, entry)
        }
        return [...entries.values()]
      } catch { return [] }
    },
    append(entry) {
      if (!validEntry(entry)) throw new RangeError('Dados do registro inválidos.')
      const key = `${entryPrefix}${entry.id}`
      if (storage.getItem(key) !== null || readJournal(storage.getItem(journalKey)).some(item => item.id === entry.id)) return
      storage.setItem(key, JSON.stringify(entry))
    },
  }
}
