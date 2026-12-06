import { useSyncExternalStore } from 'react'

const desktopQuery = '(min-width: 1101px)'
function subscribe(listener: () => void) {
  const media = window.matchMedia(desktopQuery)
  media.addEventListener('change', listener)
  return () => media.removeEventListener('change', listener)
}
const desktopSnapshot = () => window.matchMedia(desktopQuery).matches
const serverSnapshot = () => false

export function useDesktopIncidentForm() {
  return useSyncExternalStore(subscribe, desktopSnapshot, serverSnapshot)
}
