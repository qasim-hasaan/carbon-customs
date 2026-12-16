// Runs database migrations during `npm run build` on Vercel, before the new deployment goes live.
// Without DATABASE_URL (local builds, CI) it does nothing: those use the in-process database.
import { migrate } from '../server/migrate.ts'

if (!process.env.DATABASE_URL) {
  console.log('migrate: DATABASE_URL not set, skipped')
} else {
  // A failed migration fails the build, so a deployment never runs against a schema it does not expect.
  await migrate()
}
