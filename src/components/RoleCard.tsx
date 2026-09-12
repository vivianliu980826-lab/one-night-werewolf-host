import { Check, Minus, Plus } from 'lucide-react'
import type { RoleDefinition } from '../types/game'
import { RoleIcon } from './RoleIcon'

interface RoleCardProps {
  role: RoleDefinition
  count: number
  onChange: (count: number) => void
}

export function RoleCard({ role, count, onChange }: RoleCardProps) {
  const selected = count > 0

  return (
    <article className={`role-card ${selected ? 'role-card--selected' : ''}`}>
      <button
        type="button"
        className="role-card__select"
        aria-pressed={selected}
        aria-label={`${selected ? '取消选择' : '选择'}${role.name}`}
        onClick={() => onChange(selected ? 0 : 1)}
      >
        <span className="role-card__icon"><RoleIcon name={role.icon} /></span>
        <span className="role-card__name">{role.name}</span>
        <span className="role-card__check" aria-hidden="true">
          {selected && <Check size={14} strokeWidth={2.5} />}
        </span>
      </button>

      {selected && role.maxCount > 1 && (
        <div className="quantity" aria-label={`${role.name}数量`}>
          <button
            type="button"
            onClick={() => onChange(Math.max(0, count - 1))}
            aria-label={`减少${role.name}数量`}
          >
            <Minus size={16} aria-hidden="true" />
          </button>
          <span aria-live="polite">{count}</span>
          <button
            type="button"
            onClick={() => onChange(Math.min(role.maxCount, count + 1))}
            disabled={count >= role.maxCount}
            aria-label={`增加${role.name}数量`}
          >
            <Plus size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </article>
  )
}
