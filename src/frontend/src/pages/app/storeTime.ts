/** As campanhas seguem o fuso da loja, e não o do aparelho de quem usa o sistema. */
const timeZone = 'America/Fortaleza'

const dateTimeFormat = new Intl.DateTimeFormat('pt-BR', {
  timeZone,
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

const timeFormat = new Intl.DateTimeFormat('pt-BR', { timeZone, hour: '2-digit', minute: '2-digit' })

export function formatDateTime(value: string) {
  return dateTimeFormat.format(new Date(value))
}

export function formatTime(value: string) {
  return timeFormat.format(new Date(value))
}

/** Converte AAAA-MM-DD em DD/MM/AAAA. */
export function formatDate(value: string) {
  return value.split('-').reverse().join('/')
}

/** Data de hoje em AAAA-MM-DD. */
export function storeToday() {
  return new Date().toLocaleDateString('sv-SE', { timeZone })
}
