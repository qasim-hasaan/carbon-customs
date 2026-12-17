import { del, get, list, put } from '@vercel/blob'
import { dbSchema } from './db.ts'
import { HttpError } from './http.ts'

/** File storage. Production: a private Vercel Blob store, served only through /api/media. */
export interface Storage {
  put(pathname: string, body: Uint8Array, contentType: string): Promise<void>
  get(pathname: string): Promise<{ body: ReadableStream<Uint8Array>; contentType: string } | null>
  del(pathnames: string[]): Promise<void>
  list(prefix: string): Promise<{ pathname: string; uploadedAt: Date }[]>
}

let current: Storage | undefined
export const setStorage = (s: Storage | undefined) => {
  current = s
}

export function storage(): Storage {
  if (current) return current
  // A token, or a store connected through OIDC (BLOB_STORE_ID; the SDK reads the OIDC token itself).
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) throw new HttpError(503, 'storage_unavailable', 'File uploads are not available right now.')
  current = {
    put: async (pathname, body, contentType) => {
      await put(pathname, Buffer.from(body), { access: 'private', contentType, addRandomSuffix: false, allowOverwrite: false })
    },
    get: async (pathname) => {
      const r = await get(pathname, { access: 'private' })
      return r && r.statusCode === 200 ? { body: r.stream, contentType: r.blob.contentType } : null
    },
    del: async (pathnames) => {
      if (pathnames.length) await del(pathnames)
    },
    list: async (prefix) => {
      const out: { pathname: string; uploadedAt: Date }[] = []
      let cursor: string | undefined
      do {
        const page = await list({ prefix, cursor, limit: 1000 })
        out.push(...page.blobs.map((b) => ({ pathname: b.pathname, uploadedAt: b.uploadedAt })))
        cursor = page.hasMore ? page.cursor : undefined
      } while (cursor)
      return out
    },
  }
  return current
}

/** Preview deployments share the Blob store, so their files live under their own prefix. */
export const pathPrefix = () => (dbSchema() ? `${dbSchema()}/` : '')

const types = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const
export type ImageType = keyof typeof types
export const extensionOf = (t: ImageType) => types[t]

/** Identifies an image by its first bytes; the browser-supplied type and file name are not trusted. */
export function sniffImage(b: Uint8Array): ImageType | undefined {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  if ([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((v, i) => b[i] === v)) return 'image/png'
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to))
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp'
}

export const MAX_IMAGE_BYTES = 4_000_000

/** Reads an uploaded image and checks size and real type. */
export async function readImage(file: FormDataEntryValue | null, label = 'image'): Promise<{ bytes: Uint8Array; type: ImageType }> {
  if (!(file instanceof File) || file.size === 0) throw new HttpError(422, 'invalid', 'Choose an image to upload.', { [label]: 'Choose an image to upload.' })
  if (file.size > MAX_IMAGE_BYTES) throw new HttpError(413, 'too_large', 'Each image must be under 4 MB.', { [label]: 'Each image must be under 4 MB.' })
  const bytes = new Uint8Array(await file.arrayBuffer())
  const type = sniffImage(bytes)
  if (!type) throw new HttpError(415, 'unsupported_media_type', 'Only JPEG, PNG and WebP images are accepted.', { [label]: 'Only JPEG, PNG and WebP images are accepted.' })
  return { bytes, type }
}
