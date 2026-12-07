import { CalendarDays, ChartNoAxesCombined, ChevronRight, Dumbbell, History as HistoryIcon, Pencil, Timer } from 'lucide-react'
import { useState } from 'react'
import { dayLabel, duration, weekDays } from '../../domain/records.ts'
import type { Day, Entry } from '../../domain/records.ts'
import { loadVolume, trainingVolume, validSession } from '../../domain/training.ts'
import type { Exercise, WorkoutSession } from '../../domain/training.ts'
import { Dialog } from '../Dialogs.tsx'
import { number, shortDate } from '../format.ts'
import { clockLabel, WorkoutEditor } from './ActiveWorkout.tsx'
import { ExerciseThumbnail } from './ExerciseLibrary.tsx'
import type { TrainingController } from './useTraining.ts'

type LegacyWorkout = Extract<Entry, { kind: 'workout' }>

function HistoryEdit({ session, controller, catalog, close }: { session: WorkoutSession; controller: TrainingController; catalog: ReadonlyMap<string, Exercise>; close: () => void }) {
  const [value, setValue] = useState(session)
  const [error, setError] = useState('')
  return <Dialog title="Editar treino" description={dayLabel(session.day, { day: 'numeric', month: 'long', year: 'numeric' })} close={close} className="routine-dialog history-edit">
    <form className="dialog-form" onSubmit={event => {
      event.preventDefault()
      const next = { ...value, name: value.name.trim(), lines: value.lines.map(line => ({ ...line, sets: line.sets.filter(set => set.done) })).filter(line => line.sets.length) }
      if (!validSession(next)) { setError('Revise as séries e mantenha pelo menos uma série concluída.'); return }
      if (controller.change(store => store.saveSession(next))) close()
    }}>
      <div className="field-row"><label className="field">Nome do treino<input value={value.name} required maxLength={100} onChange={event => setValue({ ...value, name: event.target.value })} /></label>
        <label className="field">Duração (min)<input type="number" inputMode="numeric" min={0} max={10080} required value={Math.round(value.seconds / 60)} onChange={event => setValue({ ...value, seconds: (event.target.valueAsNumber || 0) * 60 })} /></label></div>
      <label className="field">Notas<textarea value={value.notes} maxLength={1000} rows={2} onChange={event => setValue({ ...value, notes: event.target.value })} /></label>
      <WorkoutEditor draft={value} controller={controller} catalog={catalog} editHistory update={draft => setValue(current => ({ ...current, ...draft }))} />
      {(error || controller.error) && <p className="form-error" role="alert">{error || controller.error}</p>}
      <div className="form-dock dialog-actions"><button className="primary-button" type="submit">Salvar alterações</button></div>
    </form>
  </Dialog>
}

export function History({ controller, day, catalog, legacy }: { controller: TrainingController; day: Day; catalog: ReadonlyMap<string, Exercise>; legacy: LegacyWorkout[] }) {
  const { sessions } = controller.data
  const [selected, setSelected] = useState<string>()
  const [edit, setEdit] = useState<string>()
  const item = sessions.find(row => row.id === selected)
  const editable = sessions.find(row => row.id === edit)
  const week = weekDays(day)
  const volume = trainingVolume(sessions.filter(row => row.day >= week[0] && row.day <= day))
  const count = sessions.length + legacy.length

  return <div className="history-page">
    <div className="history-log"><div className="training-section-head"><h2>Sessões realizadas</h2><span className="subtle small">{count} {count === 1 ? 'registro' : 'registros'}</span></div>
      {!sessions.length && !legacy.length ? <div className="panel training-empty"><HistoryIcon size={25} /><h2>Seu histórico começa no próximo treino</h2><p>Salve a primeira sessão para acompanhar cargas, repetições e séries ao longo do tempo.</p><a href="#treinamento/rotinas" className="secondary-button">Ir para rotinas</a></div> : <div className="panel history-list">
        {sessions.map(session => <button type="button" className="history-row" key={session.id} onClick={() => setSelected(session.id)}><span className="history-icon"><Dumbbell size={17} /></span><span><strong>{session.name}</strong><small>{dayLabel(session.day, shortDate)} · {session.lines.length} {session.lines.length === 1 ? 'exercício' : 'exercícios'}</small></span><span className="history-row-metric"><strong>{number.format(loadVolume(session.lines))} kg</strong><small>{clockLabel(session.seconds)}</small></span><ChevronRight size={17} /></button>)}
        {legacy.map(session => <div className="history-row" key={session.id}><span className="history-icon"><Dumbbell size={17} /></span><span><strong>{session.name}</strong><small>{dayLabel(session.day, shortDate)} · Registro rápido</small></span><span className="history-row-metric"><strong>{duration(session.minutes)}</strong><small>Resumo</small></span></div>)}
      </div>}
    </div>
    <aside className="panel history-volume" aria-labelledby="history-volume-title"><div className="panel-heading"><div className="panel-title"><span className="tile-icon"><ChartNoAxesCombined size={18} /></span><h2 id="history-volume-title">Volume muscular</h2></div><span className="small subtle">Esta semana</span></div>
      {volume.length ? <><table><thead><tr><th scope="col">Grupo</th><th scope="col">Dir.</th><th scope="col">Ind.</th><th scope="col">Est.</th><th scope="col">Dias</th></tr></thead><tbody>{volume.map(row => <tr key={row.muscle}><th scope="row">{row.muscle}</th><td>{row.direct}</td><td>{row.indirect}</td><td>{number.format(row.fractional)}</td><td>{row.frequency}</td></tr>)}</tbody></table><p>Estimativa por grupo = séries diretas + metade das indiretas. Frequência em dias com contribuição registrada.</p></> : <p>As séries de trabalho de sessões completas alimentam esta análise semanal.</p>}
    </aside>
    {item && <Dialog title={item.name} description={dayLabel(item.day, { day: 'numeric', month: 'long', year: 'numeric' })} className="history-dialog" close={() => setSelected(undefined)}>
      <div className="history-stats"><span><Timer size={16} /><strong>{clockLabel(item.seconds)}</strong> de duração</span><span><Dumbbell size={16} /><strong>{number.format(loadVolume(item.lines))} kg</strong> de volume</span></div>
      {item.notes && <p className="workout-notes">{item.notes}</p>}
      <div className="history-detail-lines">{item.lines.map(line => <section key={line.id}><h3><ExerciseThumbnail id={line.exercise.id} />{line.exercise.name}</h3><table><thead><tr><th scope="col">Série</th><th scope="col">Carga</th><th scope="col">Reps</th><th scope="col">RIR</th></tr></thead><tbody>{line.sets.map((set, i) => <tr key={set.id}><th scope="row">{i + 1} · {set.kind === 'work' ? 'Trabalho' : 'Aquecimento'}</th><td>{number.format(set.load ?? 0)} kg</td><td>{set.reps}</td><td>{set.rir ?? '—'}</td></tr>)}</tbody></table></section>)}</div>
      <div className="dialog-actions"><button className="secondary-button" type="button" onClick={() => { setSelected(undefined); setEdit(item.id) }}><Pencil size={16} />Editar treino</button></div>
    </Dialog>}
    {editable && <HistoryEdit controller={controller} catalog={catalog} session={editable} close={() => { setEdit(undefined); setSelected(editable.id) }} />}
  </div>
}

export function WeekCaption({ day }: { day: Day }) {
  const week = weekDays(day)
  return <span className="training-week"><CalendarDays size={15} /> {dayLabel(week[0], shortDate)} a {dayLabel(week[6], shortDate)}</span>
}
