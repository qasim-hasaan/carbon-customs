/**
 * Tagged SQL templates: values become $n parameters, never string concatenation, so user
 * input cannot change a query. Nested `sql` fragments are inlined with their own parameters.
 */
export class Sql {
  readonly strings: readonly string[]
  readonly values: readonly unknown[]
  constructor(strings: readonly string[], values: readonly unknown[]) {
    this.strings = strings
    this.values = values
  }
}

export const sql = (strings: TemplateStringsArray, ...values: unknown[]) => new Sql(strings, values)

/** Joins fragments with a literal separator, e.g. join(conditions, ' and '). */
export function join(parts: Sql[], separator = ', '): Sql {
  if (parts.length === 0) return new Sql([''], [])
  return new Sql(['', ...parts.slice(1).map(() => separator), ''], parts)
}

export function compile(query: Sql): { text: string; params: unknown[] } {
  const params: unknown[] = []
  const walk = (q: Sql): string =>
    q.strings.reduce((out, s, i) => {
      if (i === 0) return s
      const v = q.values[i - 1]
      return out + (v instanceof Sql ? walk(v) : `$${params.push(v)}`) + s
    }, '')
  return { text: walk(query), params }
}

/** Literal SQL text. Only for identifiers written in our own code, never for input. */
export const raw = (text: string) => new Sql([text], [])

/** Escapes LIKE wildcards so a search for "100%" matches literally. */
export const likeTerm = (s: string) => `%${s.replace(/[\\%_]/g, (c) => `\\${c}`)}%`

/** JSON values go in as text with an explicit ::jsonb cast; drivers would turn JS arrays into Postgres arrays. */
export const jsonb = (value: unknown) => sql`${JSON.stringify(value)}::jsonb`
