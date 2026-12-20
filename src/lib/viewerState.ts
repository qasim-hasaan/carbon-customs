/**
 * State of the 3D viewer. The still poster stays under the canvas in every state but 'ready'.
 * A retry is a fresh viewer (new canvas, new context), so it starts again from 'loading'.
 */
export type ViewerStatus = 'loading' | 'ready' | 'error' | 'timeout' | 'lost' | 'no-webgl'
export type ViewerEvent = 'ready' | 'error' | 'timeout' | 'lost'

/** Late events from a superseded load are ignored: once failed, only a retry (a new viewer) can bring the model back. */
export function nextViewerStatus(s: ViewerStatus, e: ViewerEvent): ViewerStatus {
  if (s === 'loading') return e
  if (s === 'ready' && e === 'lost') return 'lost'
  return s
}

export const viewerFailed = (s: ViewerStatus) => s !== 'loading' && s !== 'ready'

/** Why the 3D view is unavailable, and whether trying again can help. */
export const viewerProblems: Record<Exclude<ViewerStatus, 'loading' | 'ready'>, { reason: string; retry: boolean }> = {
  error: { reason: 'The 3D model could not be downloaded.', retry: true },
  timeout: { reason: 'The 3D model is taking too long to load.', retry: true },
  lost: { reason: 'The graphics card reset and the 3D view was interrupted.', retry: true },
  'no-webgl': { reason: 'This browser has WebGL turned off, so the 3D view cannot run here.', retry: false },
}
