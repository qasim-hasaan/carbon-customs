import { useEffect, useState, type DependencyList } from 'react'

/**
 * Runs an async service call and tracks its state; reruns when deps change or on reload().
 * With keepPrevious, the last result stays on screen while the next one loads (filters, paging).
 */
export function useAsync<T>(fn: () => Promise<T>, deps: DependencyList, { keepPrevious = false } = {}) {
  const [version, setVersion] = useState(0)
  const key = JSON.stringify([...deps, version])
  const [state, setState] = useState<{ key: string; data?: T; error?: Error }>()

  useEffect(() => {
    let alive = true
    fn().then(
      (data) => alive && setState({ key, data }),
      (error: Error) => alive && setState({ key, error }),
    )
    return () => {
      alive = false
    }
    // fn is recreated each render; `key` captures everything it depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const current = state?.key === key ? state : undefined
  const data = current ? current.data : keepPrevious ? state?.data : undefined
  return { data, error: current?.error, loading: !current, reload: () => setVersion((v) => v + 1) }
}

/** The value, once it has stopped changing for `ms` (search-as-you-type). */
export function useDebounced<T>(value: T, ms: number) {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setSettled(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return settled
}
