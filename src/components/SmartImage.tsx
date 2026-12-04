import { ImageOff } from 'lucide-react'
import { useState, type ImgHTMLAttributes } from 'react'

/** <img> with lazy loading by default and a visible fallback if the file fails to load. */
export function SmartImage({ className = '', alt, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const [failed, setFailed] = useState(false)
  if (failed || !props.src) {
    return (
      <div role="img" aria-label={alt} className={`placeholder-hatch flex flex-col items-center justify-center gap-2 text-muted ${className}`}>
        <ImageOff className="size-6" aria-hidden />
        <span className="text-xs">Image unavailable</span>
      </div>
    )
  }
  return <img loading="lazy" decoding="async" alt={alt} {...props} className={className} onError={() => setFailed(true)} />
}
