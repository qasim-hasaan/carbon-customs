import { Bike, Cpu, Disc3, Droplets, Gauge, Layers, Paintbrush, ScanLine, ShieldCheck, Wind, Wrench, CircleDot, type LucideProps } from 'lucide-react'

const icons = {
  maintenance: Wrench,
  diagnostics: ScanLine,
  wheels: CircleDot,
  motorcycle: Bike,
  performance: Gauge,
  tuning: Cpu,
  exhaust: Wind,
  brakes: Disc3,
  customization: Paintbrush,
  carbon: Layers,
  wrap: ShieldCheck,
  detailing: Droplets,
}

export function ServiceIcon({ name, ...props }: { name: string } & LucideProps) {
  const Icon = icons[name as keyof typeof icons] ?? Wrench
  return <Icon aria-hidden strokeWidth={1.5} {...props} />
}
