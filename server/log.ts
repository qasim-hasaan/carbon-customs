/**
 * Structured JSON logs for Vercel runtime logs. Never pass passwords, tokens, cookies or
 * customer details: log ids and counts instead.
 */
const write = (level: 'info' | 'warn' | 'error', msg: string, data?: Record<string, unknown>) => {
  const line = JSON.stringify({ level, msg, ...data, time: new Date().toISOString() })
  if (level === 'error') console.error(line)
  else if (level === 'warn') console.warn(line)
  else if (!process.env.QUIET_LOGS) console.log(line)
}

export const log = {
  info: (msg: string, data?: Record<string, unknown>) => write('info', msg, data),
  warn: (msg: string, data?: Record<string, unknown>) => write('warn', msg, data),
  error: (msg: string, err?: unknown, data?: Record<string, unknown>) =>
    write('error', msg, { ...data, error: err instanceof Error ? { name: err.name, message: err.message, code: (err as { code?: string }).code } : String(err) }),
}
