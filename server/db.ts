import { neon } from '@neondatabase/serverless'
import { compile, type Sql } from './sql.ts'
import { log } from './log.ts'

export type Row = Record<string, unknown>

export interface Db {
  query<T = Row>(query: Sql): Promise<T[]>
  /** Runs the statements in one transaction: all of them apply, or none. */
  transaction(queries: Sql[]): Promise<Row[][]>
}

let current: Db | undefined

/** Dev server and tests inject an in-process Postgres (server/local.ts); production uses Neon. */
export function setDb(db: Db | undefined) {
  current = db
}

const SLOW_MS = 500

/** Neon's HTTP driver: one HTTPS request per query, no connection pool to exhaust in serverless. */
export function db(): Db {
  if (current) return current
  const url = process.env.DATABASE_URL
  if (!url) throw new Error('DATABASE_URL is not set')
  const client = neon(url)
  const timed = async <T>(label: string, run: () => Promise<T>) => {
    const start = performance.now()
    try {
      return await run()
    } finally {
      const ms = Math.round(performance.now() - start)
      // Logs the statement shape only: parameters may hold personal data.
      if (ms > SLOW_MS) log.warn('slow query', { ms, sql: label.replace(/\s+/g, ' ').slice(0, 120) })
    }
  }
  current = {
    query: <T>(q: Sql) => {
      const { text, params } = compile(q)
      return timed(text, () => client.query(text, params) as Promise<T[]>)
    },
    transaction: (qs: Sql[]) => {
      const compiled = qs.map(compile)
      return timed(compiled[0]?.text ?? 'transaction', () => client.transaction(compiled.map((c) => client.query(c.text, c.params))) as Promise<Row[][]>)
    },
  }
  return current
}

/** Postgres error helpers: 23505 unique violation, 23503 foreign key violation. */
export const pgCode = (e: unknown) => (e as { code?: string })?.code
export const pgConstraint = (e: unknown) => (e as { constraint?: string })?.constraint
