import { useEffect, useState, type DependencyList } from 'react'

/** Runs an async service call and tracks its state; reruns when deps change. */
export function useAsync<T>(fn: () => Promise<T>, deps: DependencyList) {
  const key = JSON.stringify(deps)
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
  return { data: current?.data, error: current?.error, loading: !current }
}
