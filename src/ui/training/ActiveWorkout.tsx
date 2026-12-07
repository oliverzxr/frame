import { Check, CircleCheck, Clock3, Dumbbell, Flag, MoreHorizontal, Plus, Timer, Trash2, X } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import type { Exercise, WorkoutDraft, WorkoutLine, WorkoutSession, WorkoutSet } from '../../domain/training.ts'
import { loadVolume, moveLine, newRoutineLine, newSet, previousSets, sessionFromDraft, workoutLine } from '../../domain/training.ts'
import { Dialog } from '../Dialogs.tsx'
import { number } from '../format.ts'
import { ExerciseDetails, ExercisePicker, ExerciseThumbnail } from './ExerciseLibrary.tsx'
import { MoveButtons } from './Routines.tsx'
import type { TrainingController } from './useTraining.ts'

export function clockLabel(seconds: number) {
  const sec = Math.max(0, Math.floor(seconds))
  return [Math.floor(sec / 60), sec % 60].map(value => String(value).padStart(2, '0')).join(':')
}

function useClock() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [])
  return now
}

function RestClock({ end, change, dismiss }: { end: number; change: (end: number) => void; dismiss: () => void }) {
  const now = useClock()
  const seconds = Math.max(0, Math.ceil((end - now) / 1000))
  return <div className="rest-clock" data-complete={seconds === 0 || undefined}>
    <span className="rest-icon"><Timer size={20} /></span><div><small>{seconds ? 'Descanso' : 'Descanso concluído'}</small><strong role="timer">{clockLabel(seconds)}</strong></div>
    <button className="secondary-button" type="button" onClick={() => change(Math.max(Date.now(), end) + 15_000)}>+15 s</button>
    <button className="icon-button" type="button" aria-label="Encerrar descanso" onClick={dismiss}><X size={18} /></button>
    {seconds === 0 && <span className="sr-only" role="status">Descanso concluído</span>}
  </div>
}

function ValueInput({ value, type, index, edit }: { value: number | null; type: 'load' | 'reps' | 'rir'; index: number; edit: (value: number | null) => void }) {
  const [text, setText] = useState<string>()
  const [invalid, setInvalid] = useState(false)
  const limit = type === 'load' ? 2000 : type === 'reps' ? 999 : 10
  const min = type === 'reps' ? 1 : 0
  const name = type === 'load' ? 'Carga' : type === 'reps' ? 'Repetições' : 'RIR'

  return <input type="text" inputMode={type === 'load' ? 'decimal' : 'numeric'} className="set-input" aria-label={`${name} ${index + 1}`} aria-invalid={invalid || undefined}
    value={text ?? (value === null ? '' : String(value).replace('.', ','))} placeholder={type === 'load' ? '0' : '—'} maxLength={8}
    onFocus={() => { setText(value === null ? '' : String(value).replace('.', ',')) }} onBlur={() => { setText(undefined); setInvalid(false) }}
    onChange={event => {
      const raw = event.target.value
      setText(raw)
      if (raw === '') { setInvalid(false); edit(null); return }
      const format = type === 'load' ? /^\d+(?:[,.]\d{0,2})?$/ : /^\d+$/
      const n = Number(raw.replace(',', '.'))
      const valid = format.test(raw) && n >= min && n <= limit
      setInvalid(!valid)
      if (valid) edit(n)
    }} />
}

function LineSets({ line, previous, update, rest, editHistory }: { line: WorkoutLine; previous: WorkoutSet[]; update: (sets: WorkoutSet[]) => void; rest?: (seconds: number, sets: WorkoutSet[]) => void; editHistory: boolean }) {
  const [problem, setProblem] = useState('')
  function replace(index: number, patch: Partial<WorkoutSet>, startRest = false) {
    const sets = line.sets.map((row, i) => i === index ? { ...row, ...patch } : row)
    if (startRest && rest) rest(line.prescription.rest, sets)
    else update(sets)
  }

  return <><div className="set-grid" role="group" aria-label={`Séries de ${line.exercise.name}`}>
    <div className="set-grid-head"><span>Série</span><span>Anterior</span><span>kg</span><span>Reps</span><span>RIR</span><span><Check size={15} /><span className="sr-only">Concluir</span></span></div>
    {line.sets.map((set, i) => {
      const sequence = line.sets.slice(0, i + 1).filter(item => item.kind === set.kind).length
      const prior = previous.filter(item => item.kind === set.kind)[sequence - 1]
      return <div className="set-grid-row" key={set.id} data-completed={set.done || undefined}>
        <button type="button" className="set-type" aria-label={`Tipo da série ${i + 1}: ${set.kind === 'warmup' ? 'aquecimento' : 'trabalho'}`} title="Alternar trabalho e aquecimento" onClick={() => replace(i, { kind: set.kind === 'work' ? 'warmup' : 'work' })} data-warmup={set.kind === 'warmup' || undefined}>{set.kind === 'work' ? sequence : 'Aq'}</button>
        <button type="button" className="previous-set" title={prior ? 'Usar os valores anteriores' : undefined} disabled={!prior} onClick={() => prior && replace(i, { load: prior.load, reps: prior.reps, rir: prior.rir, done: set.done })}>{prior ? `${number.format(prior.load ?? 0)} × ${prior.reps}` : '—'}</button>
        <ValueInput type="load" index={i} value={set.load} edit={load => { replace(i, { load, done: !editHistory && load === null ? false : set.done }); setProblem('') }} />
        <ValueInput type="reps" index={i} value={set.reps} edit={reps => { replace(i, { reps, done: !editHistory && reps === null ? false : set.done }); setProblem('') }} />
        <ValueInput type="rir" index={i} value={set.rir} edit={rir => { replace(i, { rir }); setProblem('') }} />
        <button className="set-complete" type="button" aria-label={`Concluir série ${i + 1}`} title="Alternar série concluída" aria-pressed={set.done} onClick={() => {
          if (!set.done && !set.reps) { setProblem(`Informe as repetições da série ${i + 1}.`); return }
          setProblem('')
          replace(i, { done: !set.done, load: set.load ?? 0 }, !set.done && line.prescription.rest > 0 && !editHistory)
        }}><Check size={18} strokeWidth={2.4} /></button>
      </div>
    })}
  </div>{problem && <p className="form-error set-problem" role="alert">{problem}</p>}
    <div className="set-actions"><button className="secondary-button" type="button" onClick={() => update([...line.sets, newSet()])} disabled={line.sets.length >= 50}><Plus size={15} />Série</button><button className="secondary-button" type="button" onClick={() => update([...line.sets, newSet('warmup')])} disabled={line.sets.length >= 50}><Plus size={15} />Aquecimento</button><button className="icon-button" type="button" aria-label="Remover última série" title="Remover última série" onClick={() => update(line.sets.slice(0, -1))} disabled={!line.sets.length}><Trash2 size={15} /></button></div></>
}

export function WorkoutEditor({ draft, update, controller, catalog, editHistory = false }: { draft: WorkoutDraft; update: (draft: WorkoutDraft) => void; controller: TrainingController; catalog: ReadonlyMap<string, Exercise>; editHistory?: boolean }) {
  const [picking, setPicking] = useState<number>()
  const [detail, setDetail] = useState<Exercise>()
  const instance = useId()
  const setLines = (lines: WorkoutLine[]) => update({ ...draft, lines })
  return <div className="workout-lines">
    {!draft.lines.length && <div className="panel training-empty"><Dumbbell size={27} /><h2>Adicione o primeiro exercício</h2><p>Busque um movimento da biblioteca ou cadastre um exercício próprio.</p></div>}
    {draft.lines.map((line, index) => {
      const namedExercise = catalog.get(line.exercise.id)
      const prior = previousSets(controller.data.sessions.filter(item => item.id !== draft.id), line.exercise.id)
      const titleId = `${instance}-${line.id}`
      const updated = (sets: WorkoutSet[]) => draft.lines.map(item => item.id === line.id ? { ...item, sets } : item)
      return <section className="panel workout-card" key={line.id} aria-labelledby={titleId}>
        <div className="workout-card-head"><ExerciseThumbnail id={line.exercise.id} /><div><h2 id={titleId}>{namedExercise ? <button type="button" onClick={() => setDetail(namedExercise)}>{line.exercise.name}</button> : line.exercise.name}</h2><p>{line.prescription.min}–{line.prescription.max} reps · RIR {line.prescription.rir}{line.prescription.rest ? ` · ${line.prescription.rest} s de descanso` : ''}</p></div>
          <details className="workout-line-menu"><summary aria-label={`Opções de ${line.exercise.name}`}><MoreHorizontal size={21} /></summary><MoveButtons name={line.exercise.name} index={index} count={draft.lines.length}
            move={offset => setLines(moveLine(draft.lines, index, offset))} remove={() => setLines(draft.lines.filter(item => item.id !== line.id))} replace={() => setPicking(index)} /></details></div>
        {line.prescription.notes && <p className="workout-note">{line.prescription.notes}</p>}
        <LineSets line={line} previous={prior} editHistory={editHistory} update={sets => setLines(updated(sets))}
          rest={(seconds, sets) => update({ ...draft, lines: updated(sets), restUntil: Date.now() + seconds * 1000 })} />
      </section>
    })}
    <button className="secondary-button add-workout-exercise" type="button" onClick={() => setPicking(-1)} disabled={draft.lines.length >= 40}><Plus size={17} />Adicionar exercício</button>
    {picking !== undefined && <ExercisePicker controller={controller} close={() => setPicking(undefined)} title={picking < 0 ? 'Adicionar exercício' : 'Substituir exercício'} select={exercise => {
      const item = newRoutineLine(exercise)
      if (picking < 0) setLines([...draft.lines, workoutLine(item)])
      else setLines(draft.lines.map((line, i) => i === picking ? workoutLine({ ...line, exercise: item.exercise }) : line))
      setPicking(undefined)
    }} />}
    {detail && <ExerciseDetails exercise={detail} sessions={controller.data.sessions} favorite={controller.data.favorites.includes(detail.id)} onFavorite={() => controller.change(store => store.favorite(detail.id))} onClose={() => setDetail(undefined)} />}
  </div>
}

function WorkoutElapsed({ since }: { since: string }) {
  const now = useClock()
  return <strong>{clockLabel((now - Date.parse(since)) / 1000)}</strong>
}

export function ActiveWorkout({ draft, controller, catalog, done }: { draft: WorkoutDraft; controller: TrainingController; catalog: ReadonlyMap<string, Exercise>; done: (session?: WorkoutSession) => void }) {
  const [confirm, setConfirm] = useState<'finish' | 'discard' | 'details'>()
  const planned = draft.lines.reduce((sum, line) => sum + line.sets.length, 0)
  const completed = draft.lines.reduce((sum, line) => sum + line.sets.filter(set => set.done).length, 0)
  const volume = loadVolume(draft.lines)
  const update = controller.updateDraft
  const close = () => setConfirm(undefined)

  return <section className="active-page" aria-label="Treino ativo">
    <div className="panel active-summary"><div className="active-heading"><span><span className="active-dot" />Sessão ativa</span><h2>{draft.name}</h2></div><div className="active-stats"><div><span><Clock3 size={15} />Tempo</span><WorkoutElapsed since={draft.startedAt} /></div><div><span><Check size={14} />Séries</span><strong>{completed}<small> / {planned}</small></strong></div><div><span><Dumbbell size={14} />Volume</span><strong>{number.format(volume)}<small> kg</small></strong></div></div><div className="active-progress" role="progressbar" aria-label="Séries concluídas" aria-valuenow={completed} aria-valuemax={Math.max(1, planned)}><span style={{ width: `${planned ? completed / planned * 100 : 0}%` }} /></div></div>
    {draft.notes && <p className="workout-notes">{draft.notes}</p>}
    <WorkoutEditor draft={draft} update={update} controller={controller} catalog={catalog} />
    <div className="active-actions"><button type="button" className="text-button" onClick={() => setConfirm('details')}>Dados do treino</button><button type="button" className="text-button danger-text" onClick={() => setConfirm('discard')}>Descartar treino</button></div>
    <div className="finish-dock">
      {draft.restUntil !== undefined && <RestClock end={draft.restUntil} change={restUntil => update({ ...draft, restUntil })} dismiss={() => update({ ...draft, restUntil: undefined })} />}
      <button className="primary-button" type="button" disabled={!completed} onClick={() => setConfirm('finish')}><Flag size={17} />Finalizar treino</button>
    </div>
    {confirm === 'finish' && <Dialog title="Salvar treino?" description={`${completed} ${completed === 1 ? 'série concluída será salva' : 'séries concluídas serão salvas'}.${planned > completed ? ' Séries pendentes ficam fora do histórico.' : ''}`} close={close}>
      {controller.error && <p className="form-error" role="alert">{controller.error}</p>}
      <div className="dialog-actions"><button className="secondary-button" type="button" onClick={close}>Continuar treino</button><button className="primary-button" type="button" onClick={() => {
        const session = sessionFromDraft(draft)
        if (session && controller.change(store => store.finalize(draft, session))) done(session)
      }}><CircleCheck size={17} />Salvar treino</button></div>
    </Dialog>}
    {confirm === 'discard' && <Dialog title="Descartar treino?" description="A sessão em andamento será excluída deste navegador." close={close}><div className="dialog-actions"><button className="secondary-button" type="button" onClick={close}>Continuar treino</button><button className="secondary-button danger-text" type="button" onClick={() => { if (controller.change(store => store.discard(draft))) done() }}>Descartar sessão</button></div></Dialog>}
    {confirm === 'details' && <Dialog title="Dados do treino" close={close}><form className="dialog-form" onSubmit={event => {
      event.preventDefault()
      const values = new FormData(event.currentTarget)
      if (update({ ...draft, name: String(values.get('name')).trim(), notes: String(values.get('notes')).trim() })) close()
    }}><label className="field">Nome do treino<input name="name" maxLength={100} required defaultValue={draft.name} /></label><label className="field">Notas<textarea name="notes" maxLength={1000} defaultValue={draft.notes} rows={3} /></label>{controller.error && <p className="form-error" role="alert">{controller.error}</p>}<div className="dialog-actions"><button className="primary-button" type="submit">Salvar dados</button></div></form></Dialog>}
  </section>
}
