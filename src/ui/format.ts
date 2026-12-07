export const number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 })
export const decimal = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
export const clockTime = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })
export const shortDate = { day: 'numeric', month: 'short' } as const
export const weekdays = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']

export function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}
