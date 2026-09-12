import { Home, RotateCcw } from 'lucide-react'
import { Button } from '../components/Button'
import { MoonMark } from '../components/MoonMark'
import type { RoleSelection } from '../types/game'
import { getSettlementReminders } from '../utils/gameGuidance'

interface FinishedPageProps {
  onRestart: () => void
  onHome: () => void
  selection: RoleSelection
}

export function FinishedPage({ onRestart, onHome, selection }: FinishedPageProps) {
  const reminders = getSettlementReminders(selection)
  return (
    <main className="finished-page">
      <MoonMark small />
      <p className="eyebrow">THE NIGHT IS OVER</p>
      <h1>天亮了</h1>
      <p>现在开始讨论。</p>
      {reminders.length > 0 && (
        <section className="finished-reminders">
          <h2>本局结算提醒</h2>
          <ul>
            {reminders.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      )}
      <div className="finished-page__rule" />
      <div className="finished-page__actions">
        <Button
          fullWidth
          icon={<RotateCcw size={18} aria-hidden="true" />}
          onClick={onRestart}
        >
          重新开始
        </Button>
        <Button
          fullWidth
          variant="secondary"
          icon={<Home size={18} aria-hidden="true" />}
          onClick={onHome}
        >
          返回首页
        </Button>
      </div>
    </main>
  )
}
