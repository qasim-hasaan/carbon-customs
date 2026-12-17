import { Link } from 'react-router'

/** Wordmark: CARBON in full weight, a red hairline, CUSTOMS lighter. */
export function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <Link to="/" onClick={onClick} className="group inline-flex min-h-11 items-center gap-2.5 font-display text-[1.375rem] uppercase leading-none tracking-[0.14em]" aria-label="Carbon Customs home">
      <span className="font-bold">Carbon</span>{' '}
      <span aria-hidden className="h-4 w-px bg-accent transition-transform duration-500 ease-[var(--ease)] group-hover:rotate-[20deg]" />
      <span className="font-medium text-muted transition-colors group-hover:text-fg">Customs</span>
    </Link>
  )
}
