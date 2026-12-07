import { ArrowDown, ArrowRight, ArrowUp, CalendarDays, Copy, Dumbbell, Pencil, Play, Plus, Repeat2, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { sortedExercises } from '../../data/exerciseCatalog.ts'
import { moveLine, newRoutineLine, weekNames } from '../../domain/training.ts'
import type { Prescription, Routine } from '../../domain/training.ts'
import { Dialog } from '../Dialogs.tsx'
import { ExercisePicker, ExerciseThumbnail } from './ExerciseLibrary.tsx'
import type { TrainingController } from './useTraining.ts'

const demoRoutineIds = ['incline-dumbbell-press', 'seated-cable-row', 'dumbbell-shoulder-press', 'lat-pulldown', 'lateral-raises']
function exampleRoutine(): Routine {
  return { id: crypto.randomUUID(), name: 'Superiores A', weekdays: [0, 3], notes: '', lines: demoRoutineIds.flatMap(id => {
    const exercise = sortedExercises.find(item => item.id === id)
    return exercise ? [newRoutineLine(exercise)] : []
  }), updatedAt: new Date().toISOString() }
}

export function MoveButtons({ name, index, count, move, remove, replace }: { name: string; index: number; count: number; move: (offset: -1 | 1) => void; remove: () => void; replace: () => void }) {
  return <div className="line-buttons">
    <button className="icon-button" type="button" aria-label={`Subir ${name}`} disabled={index === 0} onClick={() => move(-1)}><ArrowUp size={15} /></button>
    <button className="icon-button" type="button" aria-label={`Descer ${name}`} disabled={index === count - 1} onClick={() => move(1)}><ArrowDown size={15} /></button>
    <button className="icon-button" type="button" aria-label={`Substituir ${name}`} onClick={replace}><Repeat2 size={16} /></button>
    <button className="icon-button line-remove" type="button" aria-label={`Remover ${name}`} onClick={remove}><Trash2 size={15} /></button>
  </div>
}

export function RoutineEditor({ initial, close, controller }: { initial: Routine; close: () => void; controller: TrainingController }) {
  const [routine, setRoutine] = useState(initial)
  const [expectedUpdatedAt] = useState(() => controller.data.routines.find(item => item.id === initial.id)?.updatedAt)
  const [picking, setPicking] = useState<number>()
  const [submitted, setSubmitted] = useState(false)

  function updatePrescription(index: number, value: Partial<Prescription>) {
    setRoutine(state => ({ ...state, lines: state.lines.map((line, i) => i === index ? { ...line, prescription: { ...line.prescription, ...value } } : line) }))
  }

  return <><Dialog title={initial.name ? 'Editar rotina' : 'Nova rotina'} description="Planeje os exercícios, os dias e a prescrição de cada movimento." className="routine-dialog" close={close}>
    <form className="dialog-form routine-form" onSubmit={event => {
      event.preventDefault()
      setSubmitted(true)
      if (controller.change(store => store.saveRoutine({ ...routine, name: routine.name.trim(), updatedAt: new Date().toISOString() }, expectedUpdatedAt))) close()
    }}>
      <label className="field">Nome da rotina<input required maxLength={100} value={routine.name} onChange={event => setRoutine({ ...routine, name: event.target.value })} placeholder="Ex.: Superiores A" /></label>
      <fieldset className="routine-days"><legend>Dias da semana</legend><div className="training-chips" aria-label="Dias da semana">{weekNames.map((name, i) => <button type="button" key={name} aria-pressed={routine.weekdays.includes(i)} onClick={() => setRoutine(current => ({ ...current, weekdays: current.weekdays.includes(i) ? current.weekdays.filter(day => day !== i) : [...current.weekdays, i].sort() }))}>{name}</button>)}</div></fieldset>
      <label className="field">Notas da rotina<textarea maxLength={1000} rows={2} value={routine.notes} onChange={event => setRoutine({ ...routine, notes: event.target.value })} /></label>
      <div className="edit-section-title"><h3>Exercícios</h3><button type="button" className="secondary-button" onClick={() => setPicking(-1)} disabled={routine.lines.length >= 40}><Plus size={16} />Adicionar exercício</button></div>
      {!routine.lines.length && <p className="subtle">Adicione pelo menos um exercício para salvar a rotina.</p>}
      {routine.lines.map((line, i) => <section className="routine-line" key={line.id}>
        <div className="routine-line-top"><ExerciseThumbnail id={line.exercise.id} /><strong>{line.exercise.name}</strong><MoveButtons name={line.exercise.name} index={i} count={routine.lines.length}
          move={offset => setRoutine(current => ({ ...current, lines: moveLine(current.lines, i, offset) }))} remove={() => setRoutine(current => ({ ...current, lines: current.lines.filter(item => item.id !== line.id) }))} replace={() => setPicking(i)} /></div>
        <div className="prescription-fields">{([
          ['count', 'Séries', 1, 20], ['min', 'Reps mín.', 1, 999], ['max', 'Reps máx.', line.prescription.min, 999], ['rir', 'RIR', 0, 10], ['rest', 'Descanso (s)', 0, 900],
        ] as const).map(([key, label, min, max]) => <label className="field" key={key}>{label}<input type="number" inputMode="numeric" min={min} max={max} required value={line.prescription[key] || (min === 0 ? 0 : '')} onChange={event => updatePrescription(i, { [key]: Number(event.target.value) })} /></label>)}</div>
        <label className="field">Notas do exercício<input maxLength={1000} value={line.prescription.notes} onChange={event => updatePrescription(i, { notes: event.target.value })} /></label>
      </section>)}
      {submitted && controller.error && <p className="form-error" role="alert">{controller.error}</p>}
      <div className="dialog-actions form-dock"><button type="button" className="secondary-button" onClick={close}>Cancelar</button><button className="primary-button" type="submit">Salvar rotina <ArrowRight size={17} /></button></div>
    </form>
  </Dialog>{picking !== undefined && <ExercisePicker controller={controller} close={() => setPicking(undefined)} title={picking < 0 ? 'Adicionar exercício' : 'Substituir exercício'} select={exercise => {
    const item = newRoutineLine(exercise)
    setRoutine(current => ({ ...current, lines: picking < 0 ? [...current.lines, item] : current.lines.map((line, i) => i === picking ? { ...line, exercise: item.exercise } : line) }))
    setPicking(undefined)
  }} />}</>
}

export function Routines({ controller, start }: { controller: TrainingController; start: (routine?: Routine) => void }) {
  const { data, change } = controller
  const [editing, setEditing] = useState<Routine>()
  const [filterDay, setFilterDay] = useState<number>()
  const rows = filterDay === undefined ? data.routines : data.routines.filter(routine => routine.weekdays.includes(filterDay))
  function blank() { setEditing({ id: crypto.randomUUID(), name: '', weekdays: filterDay === undefined ? [] : [filterDay], notes: '', lines: [], updatedAt: new Date().toISOString() }) }

  return <section className="routines-page" aria-label="Rotinas de treino">
    <div className="panel training-start"><div className="training-start-copy"><span className="tile-icon"><Dumbbell size={19} /></span><div><h2>{data.active ? data.active.name : 'Começar um treino'}</h2><p>{data.active ? 'Sua sessão em andamento está salva neste navegador.' : 'Escolha uma rotina ou organize os exercícios durante a sessão.'}</p></div></div><button className="primary-button" type="button" onClick={() => start()}><Play size={17} fill="currentColor" />{data.active ? 'Retomar treino' : 'Iniciar treino livre'}</button></div>
    <div className="training-section-head"><h2>Minhas rotinas</h2><button className="secondary-button" type="button" onClick={blank}><Plus size={17} />Nova rotina</button></div>
    {!!data.routines.length && <div className="training-chips week-filters" aria-label="Filtrar rotinas por dia"><CalendarDays size={17} /><button type="button" aria-pressed={filterDay === undefined} onClick={() => setFilterDay(undefined)}>Todas</button>{weekNames.map((name, i) => <button type="button" key={name} aria-pressed={filterDay === i} onClick={() => setFilterDay(i)}>{name}</button>)}</div>}
    {!rows.length ? <div className="panel training-empty"><CalendarDays size={26} /><h2>{filterDay === undefined ? 'Monte sua primeira rotina' : 'Nenhuma rotina nesse dia'}</h2><p>{filterDay === undefined ? 'Defina exercícios, dias, séries e descanso. Você também pode começar com uma rotina de exemplo editável.' : 'Crie uma rotina para o dia selecionado ou altere os dias de uma rotina existente.'}</p>{filterDay === undefined && <button className="secondary-button" type="button" onClick={() => setEditing(exampleRoutine())}>Editar rotina de exemplo</button>}</div>
      : <div className="routine-grid">{rows.map(routine => <article className="panel routine-card" key={routine.id}><header><div><p>{routine.weekdays.length ? routine.weekdays.map(day => weekNames[day]).join(' · ') : 'Sem dia fixo'}</p><h3>{routine.name}</h3></div><button className="icon-button" type="button" aria-label={`Editar ${routine.name}`} onClick={() => setEditing(routine)}><Pencil size={17} /></button></header>
        <ul>{routine.lines.slice(0, 4).map(line => <li key={line.id}><ExerciseThumbnail id={line.exercise.id} /><span>{line.exercise.name}</span><small>{line.prescription.count} × {line.prescription.min}{line.prescription.min !== line.prescription.max ? `–${line.prescription.max}` : ''}</small></li>)}</ul>
        <div className="routine-card-actions"><button className="secondary-button" type="button" onClick={() => change(store => store.saveRoutine({ ...routine, id: crypto.randomUUID(), name: `${routine.name.slice(0, 91)} (cópia)`, updatedAt: new Date().toISOString() }))}><Copy size={15} />Duplicar</button><button className="primary-button" type="button" onClick={() => start(routine)}><Play size={14} />Iniciar rotina</button></div>
      </article>)}</div>}
    {editing && <RoutineEditor key={editing.id} initial={editing} controller={controller} close={() => setEditing(undefined)} />}
  </section>
}
