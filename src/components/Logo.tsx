import { Link } from 'react-router'

export function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <Link to="/" onClick={onClick} className="font-display text-2xl font-bold uppercase tracking-[0.08em] leading-none" aria-label="Carbon Customs home">
      Carbon<span className="ml-1.5 font-medium text-accent">Customs</span>
    </Link>
  )
}
