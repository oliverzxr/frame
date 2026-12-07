export const accents = [
  { id: 'lime', name: 'Electric Lime', color: '#d0f43c' },
  { id: 'crimson', name: 'Crimson', color: '#ff748b' },
  { id: 'blue', name: 'Blue', color: '#76b8ff' },
  { id: 'violet', name: 'Violet', color: '#bb9bff' },
  { id: 'amber', name: 'Amber', color: '#ffc36d' },
  { id: 'mono', name: 'Monochrome', color: '#ededee' },
] as const

export type Accent = (typeof accents)[number]['id']
export type Mode = 'demo' | 'personal'
export type Preferences = { accent: Accent; mode: Mode; name: string; onboarded: boolean }

export const defaultPreferences: Preferences = { accent: 'lime', mode: 'demo', name: '', onboarded: false }

export function parsePreferences(value: unknown): Preferences {
  if (typeof value !== 'object' || !value) return defaultPreferences
  const input = value as Record<string, unknown>
  return {
    accent: accents.find(accent => accent.id === input.accent)?.id ?? defaultPreferences.accent,
    mode: input.mode === 'personal' ? 'personal' : 'demo',
    name: typeof input.name === 'string' ? input.name.trim().slice(0, 40) : '',
    onboarded: input.onboarded === true,
  }
}
