// Rendered both on the server (UTC) and in the browser: without an explicit time
// zone the two disagree (wrong time in the HTML, hydration mismatch). Choirs
// using the app are French, so event times are shown in Paris time.
export const APP_TIME_ZONE = 'Europe/Paris'

const eventDateFormatter = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'full',
  timeStyle: 'short',
  timeZone: APP_TIME_ZONE,
})

const dayFormatter = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', timeZone: APP_TIME_ZONE })
const monthFormatter = new Intl.DateTimeFormat('fr-FR', { month: 'short', timeZone: APP_TIME_ZONE })

/** Day and short month, for calendar-like tiles. */
export function eventDayAndMonth(date: Date | string) {
  const d = new Date(date)
  return { day: dayFormatter.format(d), month: monthFormatter.format(d) }
}

export function formatEventDate(date: Date | string) {
  return eventDateFormatter.format(new Date(date))
}
