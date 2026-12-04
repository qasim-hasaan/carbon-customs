import { LoaderCircle } from 'lucide-react'

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-24 text-muted">
      <LoaderCircle className="size-5 animate-spin" aria-hidden />
      {label}…
    </div>
  )
}

export function LoadError() {
  return (
    <p role="alert" className="py-24 text-center text-muted">
      Something went wrong while loading. Please refresh the page.
    </p>
  )
}
