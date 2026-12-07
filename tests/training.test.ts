import assert from 'node:assert/strict'
import { test } from 'node:test'
import { trainingStore } from '../src/data/training.ts'
import { beginWorkout, defaultPrescription, exerciseProgress, loadVolume, previousSets, sessionFromDraft, sessionSummary, trainingVolume, upcomingRoutines, validRoutine, validSession } from '../src/domain/training.ts'
import type { Routine, WorkoutDraft } from '../src/domain/training.ts'

const day = '2026-12-07'
const now = new Date(`${day}T12:00:00`)
const exercise = { id: 'test-press', name: 'Supino de teste', primary: ['chest', 'triceps'], secondary: ['shoulders', 'biceps'] }
const routine: Routine = { id: 'test-routine', name: 'Treino A', weekdays: [1], notes: 'Controle a descida.', lines: [{ id: 'line-a', exercise, prescription: defaultPrescription }], updatedAt: now.toISOString() }

function fixture(): WorkoutDraft {
  const draft = beginWorkout(routine, now)
  const [warmup, work, unfinished] = draft.lines[0].sets
  return { ...draft, restUntil: now.getTime() + 90000, lines: [{ ...draft.lines[0], sets: [
    { ...warmup, kind: 'warmup', load: 15, reps: 15, done: true }, { ...work, load: 62.5, reps: 10, rir: 2, done: true }, unfinished,
  ] }] }
}

function memory() {
  const values = new Map<string, string>()
  return {
    get length() { return values.size }, key: (index: number) => [...values.keys()][index] ?? null,
    getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value) },
    removeItem: (key: string) => { values.delete(key) },
  }
}

test('rotinas agendam o próximo dia local e validam prescrição, IDs e ordem da faixa', () => {
  assert.ok(validRoutine(routine))
  assert.equal(upcomingRoutines(day, [routine])[0]?.day, '2026-12-08')
  assert.equal(upcomingRoutines(day, [routine])[0]?.routineId, routine.id)
  assert.equal(validRoutine({ ...routine, weekdays: [1, 1] }), false)
  assert.equal(validRoutine({ ...routine, lines: [{ ...routine.lines[0], prescription: { ...defaultPrescription, min: 13 } }] }), false)
})

test('finalização preserva aquecimentos e exclui séries em aberto do histórico', () => {
  assert.equal(sessionFromDraft(beginWorkout(routine, now), now), undefined)
  const session = sessionFromDraft(fixture(), new Date(now.getTime() + 195000))!
  assert.ok(validSession(session))
  assert.equal(session.day, day)
  assert.equal(session.seconds, 195)
  assert.deepEqual(session.lines[0].sets.map(set => set.kind), ['warmup', 'work'])
  assert.equal(loadVolume(session.lines), 625)
  assert.equal(sessionSummary(session).minutes, 3)
})

test('volume por grupo deduplica contribuições e separa séries indiretas de carga', () => {
  const session = sessionFromDraft(fixture(), now)!
  assert.deepEqual(trainingVolume([session]), [
    { muscle: 'Peito', direct: 1, indirect: 0, fractional: 1, frequency: 1 },
    { muscle: 'Braços', direct: 1, indirect: 0, fractional: 1, frequency: 1 },
    { muscle: 'Ombros', direct: 0, indirect: 1, fractional: .5, frequency: 1 },
  ])
  assert.deepEqual(sessionSummary(session).sets, { Peito: 1, Braços: 1 })
  assert.equal(previousSets([session], exercise.id)[1].load, 62.5)
  assert.deepEqual(exerciseProgress([session], exercise.id).map(({ load, reps }) => [load, reps]), [[62.5, 10]])
})

test('sessão e cronômetro sobrevivem à reabertura com revisão e rejeitam gravação desatualizada', () => {
  const db = memory()
  const store = trainingStore(db)
  const draft = fixture()
  store.start(draft)
  const next = store.saveDraft({ ...draft, name: 'Treino em andamento' })
  assert.deepEqual(trainingStore(db).read().active, next)
  assert.throws(() => store.saveDraft(draft), /outra aba/)
  assert.throws(() => store.start(fixture()), /em andamento/)
})

test('finalizar é idempotente e editar o histórico não reabre a sessão', () => {
  const db = memory()
  const store = trainingStore(db)
  const draft = fixture()
  store.start(draft)
  const session = sessionFromDraft(draft, now)!
  store.finalize(draft, session)
  store.finalize(draft, session)
  store.saveSession({ ...session, name: 'Série revisada' })
  assert.equal(store.read().sessions.length, 1)
  assert.equal(store.read().active, undefined)
  assert.equal(store.read().sessions[0].name, 'Série revisada')
  assert.throws(() => store.saveSession(session), /outra aba/)
})

test('uma falha entre salvar a sessão e apagar o rascunho não duplica o treino', () => {
  const db = memory()
  const crashing = trainingStore({ ...db, get length() { return db.length }, removeItem() { throw new Error('Simula interrupção') } })
  const draft = fixture()
  crashing.start(draft)
  crashing.finalize(draft, sessionFromDraft(draft, now)!)
  const recovered = trainingStore(db)
  assert.equal(recovered.read().sessions.length, 1)
  assert.equal(recovered.read().active, undefined)
  recovered.start(beginWorkout(undefined, now))
  assert.ok(recovered.read().active)
})
