/** Largest side of a photo after resizing in the browser: sharp on screen, small enough to upload quickly. */
const MAX_SIDE = 1600
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp']
export const acceptImages = ACCEPTED.join(',')

/**
 * Resizes and re-encodes a photo before upload (WebP, or JPEG where the browser cannot write WebP).
 * Keeps uploads under the 4.5 MB request limit of the hosting platform and strips camera metadata such as GPS.
 */
export async function compressImage(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  if (!ACCEPTED.includes(file.type)) throw new Error(`${file.name} is not a JPEG, PNG or WebP photo.`)
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error(`${file.name} could not be read as an image.`)
  })
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  const encode = (type: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.82))
  let blob = await encode('image/webp')
  if (blob?.type !== 'image/webp') blob = await encode('image/jpeg')
  if (!blob) throw new Error(`${file.name} could not be prepared for upload.`)
  return { blob, width: canvas.width, height: canvas.height }
}
