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
/** The Neon URL. A store connected with an env prefix (e.g. IMMERSIVE_) provides <PREFIX>DATABASE_URL instead. */
export const databaseUrl = () => process.env.DATABASE_URL ?? process.env[process.env.DATABASE_ENV_PREFIX + 'DATABASE_URL']

export function db(): Db {
  if (current) return current
  const url = databaseUrl()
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
  // Preview deployments share the Neon database with production but work in their own schema:
  // each request sets search_path inside its transaction, so it cannot leak to other requests.
  const schema = dbSchema()
  const run = (compiled: { text: string; params: unknown[] }[]) =>
    schema
      ? client.transaction([client.query(`select set_config('search_path', $1, true)`, [schema]), ...compiled.map((c) => client.query(c.text, c.params))]).then((r) => r.slice(1))
      : client.transaction(compiled.map((c) => client.query(c.text, c.params)))
  current = {
    query: <T>(q: Sql) => {
      const c = compile(q)
      return timed(c.text, () => (schema ? run([c]).then((r) => r[0]) : client.query(c.text, c.params)) as Promise<T[]>)
    },
    transaction: (qs: Sql[]) => {
      const compiled = qs.map(compile)
      return timed(compiled[0]?.text ?? 'transaction', () => run(compiled) as Promise<Row[][]>)
    },
  }
  return current
}

/** Optional Postgres schema for this deployment (DB_SCHEMA), validated because it is used as an identifier. */
export function dbSchema(): string | undefined {
  const schema = process.env.DB_SCHEMA
  if (schema && !/^[a-z_][a-z0-9_]{0,40}$/.test(schema)) throw new Error('DB_SCHEMA must be a lowercase identifier')
  return schema || undefined
}

/** Postgres error helpers: 23505 unique violation, 23503 foreign key violation. */
export const pgCode = (e: unknown) => (e as { code?: string })?.code
export const pgConstraint = (e: unknown) => (e as { constraint?: string })?.constraint
