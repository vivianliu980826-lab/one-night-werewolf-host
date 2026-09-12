import {
  BedDouble,
  Copy,
  Eye,
  House,
  Leaf,
  Martini,
  Moon,
  ScanEye,
  Shuffle,
  Sparkles,
  Target,
  Users,
} from 'lucide-react'
import type { RoleIconName } from '../types/game'

const ICONS = {
  copy: Copy,
  moon: Moon,
  eye: Eye,
  users: Users,
  spark: Sparkles,
  mask: ScanEye,
  shuffle: Shuffle,
  cup: Martini,
  bed: BedDouble,
  target: Target,
  leaf: Leaf,
  home: House,
} satisfies Record<RoleIconName, typeof Moon>

export function RoleIcon({ name }: { name: RoleIconName }) {
  const Icon = ICONS[name]
  return <Icon size={25} strokeWidth={1.5} aria-hidden="true" />
}
