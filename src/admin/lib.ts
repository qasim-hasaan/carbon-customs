// Hooks and helpers for the admin pages (components live in ui.tsx).
import { createContext, useContext, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useAsync, useDebounced } from '../hooks/useAsync'
import { allows, type Permission } from '../lib/permissions'
import { ApiError, type Page } from '../services/api'
import { get, list, type StaffUser } from './api'

export const SessionContext = createContext<{ user: StaffUser | null; setUser: (u: StaffUser | null) => void }>({ user: null, setUser: () => {} })
export const useSession = () => useContext(SessionContext)

/** Fetches one page of a list endpoint with the URL's params (or the defaults for missing ones); keeps the old rows while the next page loads. */
export function useList<T>(path: string, defaults: Record<string, string> = {}) {
  const [params] = useSearchParams()
  const query = new URLSearchParams(params)
  for (const [k, v] of Object.entries(defaults)) if (!query.has(k)) query.set(k, v)
  const settled = useDebounced(query.toString(), 250)
  return useAsync<Page<T>>(() => list<T>(`${path}?${settled}`), [path, settled], { keepPrevious: true })
}

/** Updates one URL param (and goes back to page 1), so filters survive reloads and can be shared. */
export function useParam(name: string, fallback = ''): [string, (v: string) => void] {
  const [params, setParams] = useSearchParams()
  const set = (v: string) => {
    const next = new URLSearchParams(window.location.search)
    if (v && v !== fallback) next.set(name, v)
    else next.delete(name)
    if (name !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }
  return [params.get(name) ?? fallback, set]
}

/** Runs a change, tracking busy state and the error to show. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true)
    setError('')
    try {
      await fn()
      return true
    } catch (e) {
      // Validation errors name the first field that needs fixing, since admin forms are long.
      const fields = e instanceof ApiError && e.fields ? Object.entries(e.fields) : []
      setError(e instanceof Error ? (fields.length ? `${e.message} ${fields[0][0]}: ${fields[0][1]}` : e.message) : 'That did not work. Please try again.')
      return false
    } finally {
      setBusy(false)
    }
  }
  return { run, busy, error, setError }
}

/** Active staff, for "assigned to" pickers. */
export function useDirectory() {
  return useAsync(() => get<{ id: string; name: string; role: string }[]>('/admin/staff/directory'), [])
}

export const can = (user: StaffUser | null | undefined, p: Permission) => Boolean(user && allows(user.role, p))

export const td = 'px-3 py-3 align-top'

