/** A field hidden from people and screen readers. Bots that fill in every field give themselves away. */
export function Honeypot() {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
      <label>Leave this empty <input name="website" tabIndex={-1} autoComplete="off" /></label>
    </div>
  )
}

