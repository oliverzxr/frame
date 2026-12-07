import { BookOpen, ClipboardList, Download, Dumbbell, History as HistoryIcon } from 'lucide-react'
import { useMemo, useSyncExternalStore } from 'react'
import { sortedExercises } from '../../data/exerciseCatalog.ts'
import { beginWorkout } from '../../domain/training.ts'
import type { Routine, WorkoutSession } from '../../domain/training.ts'
import type { Day, Entry } from '../../domain/records.ts'
import { ActiveWorkout } from './ActiveWorkout.tsx'
import { ExerciseLibrary } from './ExerciseLibrary.tsx'
import { History, WeekCaption } from './History.tsx'
import { Routines } from './Routines.tsx'
import type { TrainingController } from './useTraining.ts'
import './training.css'

const tabs = [
  { key: 'rotinas', name: 'Rotinas', icon: ClipboardList },
  { key: 'biblioteca', name: 'Biblioteca', icon: BookOpen },
  { key: 'historico', name: 'Histórico', icon: HistoryIcon },
  { key: 'ativo', name: 'Treino ativo', icon: Dumbbell },
] as const

const subscribe = (change: () => void) => { window.addEventListener('hashchange', change); return () => window.removeEventListener('hashchange', change) }
const tabFromHash = () => tabs.find(tab => tab.key === window.location.hash.split('/')[1])?.key ?? 'rotinas'
const go = (tab: (typeof tabs)[number]['key']) => { window.location.hash = `treinamento/${tab}` }

export default function TrainingWorkspace({ controller, day, legacy, saved }: { controller: TrainingController; day: Day; legacy: Extract<Entry, { kind: 'workout' }>[]; saved?: () => void }) {
  const tab = useSyncExternalStore(subscribe, tabFromHash, () => 'rotinas' as const)
  const { data, change, error } = controller
  const catalog = useMemo(() => new Map([...sortedExercises, ...data.custom].map(exercise => [exercise.id, exercise])), [data.custom])
  const active = data.active

  function start(routine?: Routine) { if (active || change(store => store.start(beginWorkout(routine)))) go('ativo') }
  function completed(session?: WorkoutSession) {
    if (session) { saved?.(); go('historico') }
    else go('rotinas')
  }

  function exportData() {
    const backup = { schema: 'frame.training', version: 1, exportedAt: new Date().toISOString(), ...data, legacy }
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `frame-treinamento-${day}.json`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return <div className="training-workspace">
    <header className="training-header"><div><h1>{tab === 'biblioteca' ? 'Biblioteca de exercícios' : tab === 'historico' ? 'Histórico de treino' : tab === 'ativo' && active ? 'Treino ativo' : 'Treinamento'}</h1>{(tab === 'rotinas' || tab === 'historico') && <WeekCaption day={day} />}</div>
      {tab === 'historico' && <button type="button" className="secondary-button export-button" onClick={exportData}><Download size={17} />Exportar dados</button>}</header>
    <nav className="training-nav" aria-label="Áreas de treinamento">{tabs.filter(item => item.key !== 'ativo' || active || tab === 'ativo').map(({ key, name, icon: Icon }) => <a href={`#treinamento/${key}`} key={key} aria-current={key === tab ? 'page' : undefined}><Icon size={17} />{name}{key === 'ativo' && active && <span className="active-dot" />}</a>)}</nav>
    {data.unreadable && <p className="training-error" role="status">Parte dos dados locais não pôde ser lida. Os arquivos originais foram preservados.</p>}
    {error && <p className="training-error" role="alert">{error}</p>}
    <div className="training-pane" key={tab}>
      {tab === 'rotinas' && <Routines controller={controller} start={start} />}
      {tab === 'biblioteca' && <ExerciseLibrary controller={controller} />}
      {tab === 'historico' && <History controller={controller} day={day} catalog={catalog} legacy={legacy} />}
      {tab === 'ativo' && (active ? <ActiveWorkout key={active.id} draft={active} controller={controller} catalog={catalog} done={completed} /> : <div className="panel training-empty"><Dumbbell size={27} /><h2>Nenhum treino em andamento</h2><button type="button" className="primary-button" onClick={() => start()}><Dumbbell size={16} />Iniciar treino livre</button></div>)}
    </div>
  </div>
}
