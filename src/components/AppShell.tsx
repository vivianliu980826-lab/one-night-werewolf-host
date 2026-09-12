import type { ReactNode } from 'react'
import { ArrowLeft } from 'lucide-react'

interface AppShellProps {
  children: ReactNode
  title?: string
  onBack?: () => void
  compact?: boolean
  className?: string
}

export function AppShell({
  children,
  title,
  onBack,
  compact = false,
  className = '',
}: AppShellProps) {
  return (
    <div className={`app-shell ${compact ? 'app-shell--compact' : ''} ${className}`}>
      {(title || onBack) && (
        <header className="topbar">
          {onBack ? (
            <button className="topbar__back" onClick={onBack} aria-label="返回上一页">
              <ArrowLeft size={21} aria-hidden="true" />
            </button>
          ) : (
            <span className="topbar__spacer" />
          )}
          {title && <span className="topbar__title">{title}</span>}
          <span className="topbar__spacer" />
        </header>
      )}
      {children}
    </div>
  )
}
