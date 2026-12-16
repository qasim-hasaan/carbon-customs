// Small helpers shared by the public forms and the admin.

export const fieldAria = (id: string, error: string | undefined, required = false) => ({
  'aria-invalid': error ? true : undefined,
  'aria-describedby': error ? `${id}-error` : undefined,
  'aria-required': required || undefined,
})

/** Moves focus to the first field with an error, in form order. */
export function focusFirst(order: string[], errors: Record<string, string | undefined>) {
  const first = order.find((f) => errors[f])
  if (first) document.getElementById(first)?.focus()
  return Boolean(first)
}

/** Read it while handling the submit event, before any await. */
export const honeypotValue = (form: HTMLFormElement) => String(new FormData(form).get('website') ?? '') || undefined
