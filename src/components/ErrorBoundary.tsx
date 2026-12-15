import { Component, type ReactNode } from 'react'

interface Props {
  children: ReactNode
  /** Changing this clears the error, e.g. the current path. */
  resetKey?: string
  className?: string
}

/**
 * Keeps the rest of the site usable when part of it fails. The common case is a tab left
 * open across a deploy: the old page chunks are gone, and reloading fetches the new ones.
 */
export class ErrorBoundary extends Component<Props, { failed: boolean; key?: string }> {
  state = { failed: false, key: this.props.resetKey }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  static getDerivedStateFromProps({ resetKey }: Props, state: { key?: string }) {
    return resetKey === state.key ? null : { failed: false, key: resetKey }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className={this.props.className ?? 'container-page flex min-h-[60svh] flex-col items-start justify-center gap-6'}>
        <p className="max-w-md text-muted">This part of the site did not load. The site may have been updated, or your connection dropped.</p>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Reload the page</button>
      </div>
    )
  }
}
