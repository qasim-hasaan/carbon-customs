// Local development and tests only: an in-process Postgres (PGlite), files on disk, and a Node
// adapter for the Vite dev/preview server. Never imported by api/, so none of it ships to Vercel.
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'
import { PGlite } from '@electric-sql/pglite'
import { setDb, type Db, type Row } from './db.ts'
import { migrate } from './migrate.ts'
import { compile, sql } from './sql.ts'
import { setStorage, type Storage } from './storage.ts'
import { hashPassword } from './auth.ts'

export async function createLocalDb(dataDir = 'memory://'): Promise<Db> {
  const pg = await PGlite.create(dataDir)
  const exec = async (q: Parameters<Db['query']>[0], run: (t: string, p: unknown[]) => Promise<{ rows: unknown[] }>) => {
    const c = compile(q)
    return (await run(c.text, c.params)).rows as Row[]
  }
  return {
    query: async <T>(q: Parameters<Db['query']>[0]) => (await exec(q, (t, p) => pg.query(t, p))) as T[],
    transaction: (qs) => pg.transaction(async (tx) => {
      const out: Row[][] = []
      for (const q of qs) out.push(await exec(q, (t, p) => tx.query(t, p)))
      return out
    }),
  }
}

export function fsStorage(root: string): Storage {
  const file = (p: string) => join(root, p)
  return {
    put: async (p, body, contentType) => {
      mkdirSync(dirname(file(p)), { recursive: true })
      writeFileSync(file(p), body)
      writeFileSync(`${file(p)}.type`, contentType)
    },
    get: async (p) => {
      try {
        return { body: Readable.toWeb(Readable.from(readFileSync(file(p)))) as ReadableStream<Uint8Array>, contentType: readFileSync(`${file(p)}.type`, 'utf8') }
      } catch {
        return null
      }
    },
    del: async (ps) => ps.forEach((p) => rmSync(file(p), { force: true })),
    list: async (prefix) => {
      const out: { pathname: string; uploadedAt: Date }[] = []
      const walk = (dir: string) => {
        let entries: string[] = []
        try { entries = readdirSync(file(dir)) } catch { return }
        for (const e of entries) {
          const rel = dir ? `${dir}/${e}` : e
          if (statSync(file(rel)).isDirectory()) walk(rel)
          else if (!e.endsWith('.type') && rel.startsWith(prefix)) out.push({ pathname: rel, uploadedAt: statSync(file(rel)).mtime })
        }
      }
      walk('')
      return out
    },
  }
}

/** Login for the local database only (it is created fresh on your machine, never in production). */
export const devAdmin = { email: 'admin@carboncustoms.example', password: 'local-dev-password' }

/** Sets up the local database and file store, and creates the dev admin if there is no staff yet. */
export async function startLocal(opts: { dataDir?: string; filesDir: string; quiet?: boolean }) {
  const db = await createLocalDb(opts.dataDir)
  setDb(db)
  setStorage(fsStorage(opts.filesDir))
  await migrate(db, opts.quiet ? () => {} : console.log)
  const [{ n }] = await db.query<{ n: number }>(sql`select count(*)::int as n from staff`)
  if (n === 0) {
    await db.query(sql`insert into staff (email, name, role, password_hash) values (${devAdmin.email}, 'Local Admin', 'super_admin', ${await hashPassword(devAdmin.password)})`)
    if (!opts.quiet) console.log(`local admin: ${devAdmin.email} / ${devAdmin.password} (local database only)`)
  }
  return db
}

/** Connects a Node request to the Web-standard handler that runs on Vercel. */
export function nodeAdapter(handle: (req: Request) => Promise<Response>) {
  return async (req: IncomingMessage, res: ServerResponse) => {
    const headers = new Headers()
    for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
    headers.set('x-real-ip', req.socket.remoteAddress ?? '127.0.0.1')
    const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
    const request = new Request(`http://${req.headers.host}${req.url}`, {
      method: req.method,
      headers,
      body: hasBody ? (Readable.toWeb(req) as ReadableStream) : undefined,
      ...(hasBody && { duplex: 'half' }),
    } as RequestInit)
    const response = await handle(request)
    res.statusCode = response.status
    response.headers.forEach((v, k) => k !== 'set-cookie' && res.setHeader(k, v))
    const cookies = response.headers.getSetCookie()
    if (cookies.length) res.setHeader('set-cookie', cookies)
    res.end(Buffer.from(await response.arrayBuffer()))
  }
}
