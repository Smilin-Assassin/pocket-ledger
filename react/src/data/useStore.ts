import { useSyncExternalStore } from 'react'
import { onChange, state, ui } from './store.js'

// Every change in the data layer bumps this number, so React re-reads state, ui and the money maths.
let version = 0
const listeners = new Set<() => void>()
let hooked = false
function hook() {
  if (hooked) return
  hooked = true
  onChange(() => {
    version++
    listeners.forEach((l) => l())
  })
}
export function useStore() {
  hook()
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => version,
  )
  return { state, ui }
}
export function bump() {
  version++
  listeners.forEach((l) => l())
}
