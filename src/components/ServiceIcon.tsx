import { Bike, ClipboardCheck, Cog, Droplets, Gauge, Paintbrush, ScanLine, Wrench, type LucideProps } from 'lucide-react'

const icons = {
  maintenance: Wrench,
  diagnostics: ScanLine,
  repairs: Cog,
  customization: Paintbrush,
  performance: Gauge,
  motorcycle: Bike,
  detailing: Droplets,
  inspection: ClipboardCheck,
}

export function ServiceIcon({ name, ...props }: { name: string } & LucideProps) {
  const Icon = icons[name as keyof typeof icons] ?? Wrench
  return <Icon aria-hidden strokeWidth={1.5} {...props} />
}
