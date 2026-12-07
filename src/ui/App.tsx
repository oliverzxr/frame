import { Activity, ArrowRight, CalendarDays, ChevronRight, CircleHelp, Dumbbell, Ellipsis, LayoutGrid, Moon, Palette, Plus, ScanLine, Settings, Utensils } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, MouseEvent } from 'react'
import { getDashboard } from '../domain/dashboard.ts'
import { dayKey, dayLabel, makeEntry } from '../domain/records.ts'
import type { EntryInput, EntryKind, PlannedWorkout } from '../domain/records.ts'
import { beginWorkout, sessionSummary, upcomingRoutines } from '../domain/training.ts'
import { accents } from '../config/preferences.ts'
import type { Accent, BodyModel, Mode, Preferences } from '../config/preferences.ts'
import { demoName, demoSource } from '../data/demo.ts'
import { isJournalKey, localJournal, preferencesKey, readPreferences, writePreferences } from '../data/local.ts'
import { ActivityPanel, Dashboard, NutritionPanel, SleepPanel, WeightPanel } from './Dashboard.tsx'
import { AccentChoices, BodyChoices, Dialog, ModeChoices, Onboarding, RecordDialog } from './Dialogs.tsx'
import { athleticEnabled } from './anatomy/assets.ts'
import { capitalize, shortDate } from './format.ts'
import { useTraining } from './training/useTraining.ts'

const TrainingWorkspace = lazy(() => import('./training/TrainingWorkspace.tsx'))

const sections = [
  { id: 'inicio', name: 'Visão geral', mobile: 'Início', icon: LayoutGrid },
  { id: 'treinamento', name: 'Treinamento', mobile: 'Treino', icon: Dumbbell },
  { id: 'nutricao', name: 'Nutrição', mobile: 'Nutrição', icon: Utensils },
  { id: 'sono', name: 'Sono e recuperação', mobile: 'Sono', icon: Moon },
  { id: 'corpo', name: 'Corpo', mobile: 'Corpo', icon: ScanLine },
  { id: 'evolucao', name: 'Evolução', mobile: 'Evolução', icon: Activity },
  { id: 'configuracoes', name: 'Configurações', mobile: 'Configurações', icon: Settings },
] as const

type Route = (typeof sections)[number]['id']
type Overlay = { type: 'record'; kind?: EntryKind } | { type: 'plan'; plan: PlannedWorkout } | { type: 'onboarding' | 'theme' | 'more' }

const storage = {
  getItem: (key: string) => window.localStorage.getItem(key),
  setItem: (key: string, value: string) => window.localStorage.setItem(key, value),
  key: (index: number) => window.localStorage.key(index),
  get length() { return window.localStorage.length },
}
const journal = localJournal(storage)

function currentRoute(): Route {
  return sections.find(section => section.id === window.location.hash.slice(1).split('/')[0])?.id ?? 'inicio'
}

function Brand() {
  return <span className="brand"><svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="currentColor"/><path d="M9 17.5V11l2-2h11m1 5.5V21l-2 2H10m3-4v-4.5l1.5-1.5h5m-1.5 3h-4.5" fill="none" stroke="var(--accent-ink)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg><span>frame</span></span>
}

function SectionLink({ section, route, mobile, onClick }: { section: (typeof sections)[number]; route: Route; mobile?: boolean; onClick?: (event: MouseEvent<HTMLAnchorElement>) => void }) {
  const Icon = section.icon
  return <a href={`#${section.id}`} className="nav-link" onClick={onClick} aria-current={section.id === route ? 'page' : undefined}><Icon size={19} strokeWidth={1.75} /><span>{mobile ? section.mobile : section.name}</span></a>
}

function Sidebar({ route, mode, name, openOnboarding }: { route: Route; mode: Mode; name: string; openOnboarding: () => void }) {
  return <aside className="sidebar"><a href="#inicio" className="brand-link" aria-label="frame, início"><Brand /></a>
    <nav aria-label="Navegação principal" className="side-nav">
      {sections.slice(0, 6).map(section => <SectionLink key={section.id} section={section} route={route} />)}
      <div className="nav-divider" /><SectionLink section={sections[6]} route={route} />
    </nav>
    <div className="side-bottom">
      <button type="button" className="sidebar-guide" onClick={openOnboarding}><CircleHelp size={17} strokeWidth={1.7} /> {mode === 'demo' ? 'Configurar meu painel' : 'Rever configuração'} <ChevronRight size={15} /></button>
      <a href="#configuracoes" className="side-profile"><span className="avatar">{name ? name.slice(0, 1).toLocaleUpperCase('pt-BR') : 'F'}</span><span><strong>{name || 'Seu espaço'}</strong><small>{mode === 'demo' ? 'Perfil demonstrativo' : 'Perfil local'}</small></span><Ellipsis size={18} /></a>
    </div>
  </aside>
}

const moduleIntro: Partial<Record<Route, { description: string; record?: EntryKind }>> = {
  nutricao: { description: 'Confira as calorias e os macronutrientes de hoje. O diário completo e a busca de alimentos virão depois.', record: 'meal' },
  sono: { description: 'A duração registrada noite a noite ajuda a conhecer sua rotina de sono.', record: 'sleep' },
  corpo: { description: 'Veja suas pesagens ao longo do tempo. Medidas e fotos privadas entram em uma próxima etapa.', record: 'weight' },
  evolucao: { description: 'Reveja seus registros recentes. Comparações e análises entre módulos virão depois.' },
}

export function App() {
  const [route, setRoute] = useState(currentRoute)
  const [preferences, setPreferences] = useState(() => readPreferences(storage))
  const [entries, setEntries] = useState(journal.list)
  const [day, setDay] = useState(() => dayKey(new Date()))
  const [range, setRange] = useState<7 | 30>(7)
  const [overlay, setOverlay] = useState<Overlay>()
  const [previewAccent, setPreviewAccent] = useState<Accent>()
  const [notice, setNotice] = useState('')
  const content = useRef<HTMLElement>(null)
  const toastTimeout = useRef<number>(undefined)
  const training = useTraining()

  const demo = preferences.mode === 'demo'
  const source = useMemo(() => demo ? demoSource : { day, entries: [...entries, ...training.data.sessions.map(sessionSummary)], upcoming: upcomingRoutines(day, training.data.routines, training.data.sessions) }, [day, demo, entries, training.data.sessions, training.data.routines])
  const view = useMemo(() => getDashboard(source, range), [source, range])
  const name = preferences.name || (demo ? demoName : '')
  const section = sections.find(item => item.id === route)!
  const module = moduleIntro[route]
  const date = capitalize(dayLabel(view.day, { weekday: 'long', day: 'numeric', month: 'long' }))
  const accent = accents.find(item => item.id === (previewAccent ?? preferences.accent)) ?? accents[0]

  useEffect(() => {
    function handleHash() {
      setRoute(currentRoute())
      window.scrollTo(0, 0)
      window.requestAnimationFrame(() => content.current?.focus({ preventScroll: true }))
    }
    function handleStorage(event: StorageEvent) {
      if (event.key === preferencesKey || event.key === null) setPreferences(readPreferences(storage))
      if (isJournalKey(event.key)) setEntries(journal.list())
    }
    function refreshDay() { setDay(dayKey(new Date())) }
    const timer = window.setInterval(refreshDay, 60_000)
    window.addEventListener('hashchange', handleHash)
    window.addEventListener('storage', handleStorage)
    window.addEventListener('focus', refreshDay)
    return () => {
      window.removeEventListener('hashchange', handleHash)
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener('focus', refreshDay)
      window.clearInterval(timer)
    }
  }, [])

  useEffect(() => { document.title = `frame · ${section.name}` }, [section.name])

  function flash(message: string) {
    window.clearTimeout(toastTimeout.current)
    setNotice(message)
    toastTimeout.current = window.setTimeout(() => setNotice(''), 4500)
  }

  function persist(value: Preferences) {
    setPreferences(value)
    try {
      writePreferences(storage, value)
      return true
    } catch {
      flash('Preferências aplicadas nesta sessão. O navegador não permitiu salvá-las.')
      return false
    }
  }

  function close() { setOverlay(undefined); setPreviewAccent(undefined) }
  function openRecord(kind?: EntryKind) { setOverlay({ type: 'record', kind }) }
  function openPlan(plan: PlannedWorkout) { setOverlay({ type: 'plan', plan }) }
  function openOnboarding() { setOverlay({ type: 'onboarding' }) }
  function changeAccent(accent: Accent) { persist({ ...preferences, accent }) }
  function changeBody(body: BodyModel) { persist({ ...preferences, body }) }
  function changeMode(mode: Mode) { persist({ ...preferences, mode }) }

  function saveRecord(input: EntryInput) {
    const now = new Date()
    try { journal.append(makeEntry(input, crypto.randomUUID(), now)) } catch { return false }
    setDay(dayKey(now))
    setEntries(journal.list())
    if (!demo || persist({ ...preferences, mode: 'personal' })) flash('Registro salvo em Meus registros.')
    close()
    return true
  }

  return <div className="app" data-accent={accent.id} style={{ '--accent': accent.color } as CSSProperties}>
    <a className="skip-link" href="#conteudo" onClick={event => { event.preventDefault(); content.current?.focus(); content.current?.scrollIntoView() }}>Pular para o conteúdo</a>
    <Sidebar route={route} mode={preferences.mode} name={name} openOnboarding={openOnboarding} />
    <div className="workspace">
      <header className="topbar"><div className="topbar-inner">
        <a href="#inicio" className="mobile-brand" aria-label="frame, início"><Brand /></a>
        <span className="breadcrumb"><span>Meu painel</span><ChevronRight size={13} /><strong>{section.name}</strong></span>
        <div className="top-actions"><span className="mode-badge" title={demo && route !== 'treinamento' ? 'Todos os dados desta visão são fictícios' : 'Registros deste navegador'}><span />{demo && route !== 'treinamento' ? 'Dados fictícios' : 'Meus registros'}</span><button type="button" className="icon-button appearance-button" aria-label="Personalizar aparência" onClick={() => setOverlay({ type: 'theme' })}><Palette size={18} strokeWidth={1.75} /></button></div>
      </div></header>
      <main ref={content} tabIndex={-1} id="conteudo" className="main-content">
        {route !== 'treinamento' && <div className={`intro ${route === 'inicio' ? 'dashboard-intro' : ''}`}>
          <div className="intro-copy">
            <h1>{route === 'inicio' ? (name ? `Olá, ${name}.` : 'Olá.') : section.name}</h1>
            {route === 'inicio' ? <div className="intro-date"><CalendarDays size={15} />{date}</div> : <p>{module?.description ?? 'Personalize a aparência e escolha os dados do seu painel.'}</p>}
          </div>
          {route !== 'configuracoes' && <div className="intro-actions">{route === 'inicio' && <a className="secondary-button quick-desktop" href={training.data.active ? '#treinamento/ativo' : '#treinamento'}><Dumbbell size={17} />{training.data.active ? 'Retomar treino' : 'Treinar'}</a>}<button className="primary-button quick-desktop" type="button" onClick={() => openRecord(module?.record)}><Plus size={18} strokeWidth={2.3} />{module?.record ? 'Novo registro' : 'Registrar'}</button></div>}
        </div>}
        {route === 'inicio' && <Dashboard view={view} range={range} accent={accent.color} body={athleticEnabled ? preferences.body : undefined} onRange={setRange} onRecord={openRecord} onPlan={openPlan} />}
        {route === 'treinamento' && <Suspense fallback={<p className="training-loading" role="status"><span className="training-spinner" />Carregando treinamento</p>}><TrainingWorkspace controller={training} day={day} legacy={entries.filter(entry => entry.kind === 'workout')} saved={() => { if (demo) changeMode('personal'); flash('Treino salvo no histórico.') }} /></Suspense>}
        {route === 'configuracoes' && <div className="settings-grid"><section className="panel settings-panel"><h2>Aparência</h2><AccentChoices value={preferences.accent} change={changeAccent} />{athleticEnabled && <BodyChoices value={preferences.body} change={changeBody} />}</section><section className="panel settings-panel"><h2>Painel</h2><ModeChoices mode={preferences.mode} change={changeMode} /><button type="button" className="secondary-button" onClick={openOnboarding}>{preferences.onboarded ? 'Rever configuração inicial' : 'Configuração inicial'} <ArrowRight size={16} /></button></section></div>}
        {module && <div className="module-grid">
          {route === 'nutricao' && <NutritionPanel macros={view.macros} target={view.targets?.macros} onRecord={() => openRecord('meal')} />}
          {route === 'sono' && <SleepPanel view={view} onRecord={() => openRecord('sleep')} />}
          {route === 'corpo' && <WeightPanel view={view} range={range} onRange={setRange} onRecord={() => openRecord('weight')} />}
          {route === 'evolucao' && <ActivityPanel activity={view.activity} day={view.day} />}
        </div>}
        <footer className="main-footer"><span>{demo && route !== 'treinamento' ? 'Dados fictícios para demonstração.' : 'Dados salvos neste navegador.'}</span><a href="#configuracoes">Preferências <ChevronRight size={14} /></a></footer>
      </main>
    </div>
    <nav className="bottom-nav" aria-label="Navegação móvel">
      <SectionLink section={sections[0]} route={route} mobile /><SectionLink section={sections[1]} route={route} mobile />
      <button className="mobile-record" type="button" onClick={() => openRecord()}><span><Plus size={22} strokeWidth={2.4} /></span>Registrar</button>
      <SectionLink section={sections[2]} route={route} mobile />
      <button className="nav-link" type="button" data-active={sections.slice(3).some(item => item.id === route) || undefined} onClick={() => setOverlay({ type: 'more' })}><Ellipsis size={22} />Mais</button>
    </nav>
    <div role="status" className="toast-region">{notice && <div className="toast">{notice}</div>}</div>
    {overlay?.type === 'record' && <RecordDialog key={overlay.kind ?? 'choose'} kind={overlay.kind} choose={openRecord} close={close} save={saveRecord} demo={demo} />}
    {overlay?.type === 'onboarding' && <Onboarding preferences={preferences} preview={setPreviewAccent} close={close} save={value => { if (persist(value)) flash('Painel configurado.'); close(); window.location.hash = 'inicio' }} />}
    {overlay?.type === 'theme' && <Dialog title="Aparência" close={close}><AccentChoices value={preferences.accent} change={changeAccent} />{athleticEnabled && <BodyChoices value={preferences.body} change={changeBody} />}<div className="dialog-actions"><button type="button" className="primary-button" onClick={close}>Concluir</button></div></Dialog>}
    {overlay?.type === 'more' && <Dialog title="Mais" close={close}><nav className="more-nav" aria-label="Outras áreas">{sections.slice(3).map(item => <SectionLink section={item} route={route} key={item.id} onClick={close} />)}</nav><button className="secondary-button" type="button" onClick={openOnboarding}>Configuração inicial <ArrowRight size={16} /></button></Dialog>}
    {overlay?.type === 'plan' && <Dialog title={overlay.plan.title} description={`${capitalize(dayLabel(overlay.plan.day, { weekday: 'long' }))}, ${dayLabel(overlay.plan.day, shortDate)}${overlay.plan.minutes ? ` · ${overlay.plan.minutes} min · Treino demonstrativo` : ''}`} close={close}><ol className="plan-exercises">{overlay.plan.exercises.map((exercise, i) => <li key={`${exercise}-${i}`}>{exercise}</li>)}</ol>{overlay.plan.routineId && <div className="dialog-actions"><button className="primary-button" onClick={() => {
      const routine = training.data.routines.find(item => item.id === overlay.plan.routineId)
      if (training.data.active || (routine && training.change(store => store.start(beginWorkout(routine))))) { close(); window.location.hash = 'treinamento/ativo' }
      else flash('Abra Treinamento para verificar a rotina.')
    }}>Iniciar treino <ArrowRight size={17} /></button></div>}</Dialog>}
  </div>
}
