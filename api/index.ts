// The single Vercel Function behind /api/* (vercel.json rewrites every API path here).
import { handle } from '../server/app.ts'

export default { fetch: handle }
