import { ArrowLeft, ArrowRight, Check, ChevronRight, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { accents } from '../config/preferences.ts'
import type { Accent, BodyModel, Mode, Preferences } from '../config/preferences.ts'
import { athleticEnabled } from './anatomy/assets.ts'
import { muscleGroups, validInput } from '../domain/records.ts'
import type { EntryInput, EntryKind, Muscle } from '../domain/records.ts'
import { entryTypes } from './Dashboard.tsx'

let openDialogs = 0
let initialBodyOverflow = ''

export function Dialog({ title, description, children, close, className = '' }: { title: string; description?: string; children: ReactNode; close: () => void; className?: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const dialog = ref.current!
    const before = document.activeElement
    dialog.showModal()
    if (openDialogs++ === 0) initialBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      dialog.close()
      if (--openDialogs === 0) document.body.style.overflow = initialBodyOverflow
      if (before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true })
    }
  }, [])

  return <dialog className={`dialog ${className}`} ref={ref} aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined} onCancel={event => { event.preventDefault(); close() }} onClick={event => {
    if (event.target !== event.currentTarget) return
    const box = event.currentTarget.getBoundingClientRect()
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) close()
  }}>
    <div className="dialog-head"><div><h2 id={titleId}>{title}</h2>{description && <p id={descriptionId}>{description}</p>}</div><button className="icon-button" type="button" onClick={close} aria-label="Fechar"><X size={20} /></button></div>
    {children}
  </dialog>
}

export function AccentChoices({ value, change }: { value: Accent; change: (accent: Accent) => void }) {
  return <fieldset className="accent-field"><legend>Cor de destaque</legend><div className="accent-options">
    {accents.map(accent => <label key={accent.id} className="accent-option" data-selected={accent.id === value || undefined}>
      <input type="radio" name="accent" value={accent.id} checked={value === accent.id} onChange={() => change(accent.id)} />
      <span className="swatch" style={{ backgroundColor: accent.color }} aria-hidden="true">{accent.id === value && <Check size={14} strokeWidth={2.7} />}</span><span>{accent.name}</span>
    </label>)}
  </div></fieldset>
}

export function ModeChoices({ mode, change }: { mode: Mode; change: (mode: Mode) => void }) {
  return <fieldset className="mode-field"><legend>Dados da visão geral</legend><div className="mode-options">
    <label data-selected={mode === 'demo' || undefined}><input type="radio" name="mode" checked={mode === 'demo'} onChange={() => change('demo')} /><span><strong>Demonstração</strong><small>Explore com dados fictícios de peso, treino, sono e refeições.</small></span></label>
    <label data-selected={mode === 'personal' || undefined}><input type="radio" name="mode" checked={mode === 'personal'} onChange={() => change('personal')} /><span><strong>Meus registros</strong><small>Veja somente os registros salvos neste navegador.</small></span></label>
  </div></fieldset>
}

export function BodyChoices({ value, change }: { value: BodyModel; change: (body: BodyModel) => void }) {
  return <fieldset className="accent-field body-field"><legend>Modelo anatômico</legend><div className="body-options">
    {([['male', 'Masculino'], ['female', 'Feminino']] as const).map(([body, label]) => <label className="body-option" key={body} data-selected={value === body || undefined}>
      <input type="radio" name="anatomy-body" checked={value === body} onChange={() => change(body)} />{label}
    </label>)}
  </div></fieldset>
}

export function Onboarding({ preferences, preview, save, close }: { preferences: Preferences; preview: (accent: Accent) => void; save: (preferences: Preferences) => void; close: () => void }) {
  const [step, setStep] = useState(1)
  const [name, setName] = useState(preferences.name)
  const [accent, setAccent] = useState(preferences.accent)
  const [body, setBody] = useState(preferences.body)
  const [mode, setMode] = useState(preferences.mode)

  return <Dialog title={step === 1 ? 'Deixe o frame com a sua cara' : 'Escolha como começar'} description={step === 1 ? 'Defina como você quer aparecer no painel.' : 'Você pode alternar entre as duas visões em Configurações.'} close={close}>
    <form className="dialog-form" onSubmit={event => {
      event.preventDefault()
      if (step === 1) setStep(2)
      else save({ accent, body, mode, name: name.trim(), onboarded: true })
    }}>
      {step === 1 ? <><label className="field">Como podemos chamar você? <span>Opcional</span><input value={name} onChange={event => setName(event.target.value)} maxLength={40} placeholder="Seu nome" autoComplete="given-name" /></label>
        <AccentChoices value={accent} change={color => { setAccent(color); preview(color) }} />
        {athleticEnabled && <BodyChoices value={body} change={setBody} />}
      </> : <ModeChoices mode={mode} change={setMode} />}
      <div className="dialog-actions"><div className="onboarding-progress"><span data-current={step === 1 || undefined} /><span data-current={step === 2 || undefined} /><span className="sr-only">Etapa {step} de 2</span></div>{step === 2 && <button type="button" className="secondary-button" onClick={() => setStep(1)}><ArrowLeft size={16} />Voltar</button>}<button className="primary-button" type="submit">{step === 1 ? 'Continuar' : 'Abrir painel'} <ArrowRight size={17} /></button></div>
    </form>
  </Dialog>
}

type FieldProps = { name: string; label: string; min: number; max: number; step?: string; placeholder?: string; required?: boolean }

function Numeric({ name, label, min, max, step = '1', placeholder, required = true }: FieldProps) {
  return <label className="field">{label}<input type="number" name={name} min={min} max={max} step={step} inputMode={step === '1' ? 'numeric' : 'decimal'} placeholder={placeholder} required={required} /></label>
}

export function RecordDialog({ kind, choose, close, save, demo }: { kind?: EntryKind; choose: (kind: EntryKind) => void; close: () => void; save: (input: EntryInput) => boolean; demo: boolean }) {
  const [error, setError] = useState('')

  function submit(event: FormEvent<HTMLFormElement>, selected: EntryKind) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const n = (key: string) => Number(form.get(key))
    const name = String(form.get('name') ?? '').trim()
    let input: EntryInput
    switch (selected) {
      case 'weight': input = { kind: selected, kg: n('kg') }; break
      case 'meal': input = { kind: selected, name, macros: { protein: n('protein'), carbs: n('carbs'), fat: n('fat') } }; break
      case 'sleep': input = { kind: selected, minutes: n('hours') * 60 + n('minutes') }; break
      case 'workout': {
        const sets: Partial<Record<Muscle, number>> = {}
        for (const group of muscleGroups) if (n(group) > 0) sets[group] = n(group)
        input = { kind: selected, name, minutes: n('minutes'), sets }
        break
      }
    }
    if (!validInput(input)) {
      setError(selected === 'meal' ? 'Dê um nome à refeição e informe pelo menos um macronutriente.' : 'Revise os campos e informe um valor válido.')
      return
    }
    if (!save(input)) setError('O navegador não conseguiu salvar o registro. Verifique o armazenamento e tente novamente.')
  }

  if (!kind) return <Dialog title="O que você quer registrar?" description="O registro será salvo neste navegador." close={close}><div className="record-options">
    {Object.entries(entryTypes).map(([id, { title, icon: Icon, instruction }]) => <button key={id} type="button" onClick={() => choose(id as EntryKind)}><span className="tile-icon"><Icon size={18} /></span><span><strong>{title}</strong><small>{instruction}</small></span><ChevronRight size={19} /></button>)}
  </div></Dialog>

  return <Dialog title={`Registrar ${entryTypes[kind].title.toLowerCase()}`} description={demo ? 'Ao salvar, você vai para Meus registros.' : 'O registro será salvo para hoje neste navegador.'} close={close}>
    <form className="dialog-form" onSubmit={event => submit(event, kind)}>
      {kind === 'weight' && <Numeric name="kg" label="Peso (kg)" min={20} max={500} step="0.1" placeholder="78,3" />}
      {kind === 'sleep' && <div className="field-row"><Numeric name="hours" label="Horas" min={0} max={24} placeholder="7" /><Numeric name="minutes" label="Minutos adicionais" min={0} max={59} placeholder="30" required={false} /></div>}
      {kind === 'meal' && <><label className="field">Nome da refeição<input name="name" maxLength={60} required placeholder="Almoço" /></label><div className="field-row three"><Numeric name="protein" label="Proteína (g)" min={0} max={500} step="0.1" required={false} /><Numeric name="carbs" label="Carboidratos (g)" min={0} max={500} step="0.1" required={false} /><Numeric name="fat" label="Gordura (g)" min={0} max={500} step="0.1" required={false} /></div></>}
      {kind === 'workout' && <><div className="field-row"><label className="field">Nome do treino<input name="name" maxLength={60} required placeholder="Superiores A" /></label><Numeric name="minutes" label="Duração (min)" min={1} max={720} placeholder="55" /></div><details className="workout-details"><summary>Séries diretas por grupo <span>Opcional</span></summary><div className="field-row three">{muscleGroups.map(group => <Numeric key={group} name={group} label={group} min={0} max={99} required={false} />)}</div></details></>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="dialog-actions"><button className="secondary-button" type="button" onClick={close}>Cancelar</button><button className="primary-button" type="submit">Salvar registro <Check size={17} /></button></div>
    </form>
  </Dialog>
}
