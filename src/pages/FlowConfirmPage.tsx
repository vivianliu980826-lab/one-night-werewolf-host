import { Play } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { Button } from '../components/Button'
import type { NightStep, RoleSelection } from '../types/game'
import { getDoppelgangerGuidance, getSetupReminders } from '../utils/gameGuidance'
import { isTimedNightStep } from '../utils/nightStep'

interface FlowConfirmPageProps {
  flow: NightStep[]
  selection: RoleSelection
  onBack: () => void
  onStart: () => void
}

export function FlowConfirmPage({
  flow,
  selection,
  onBack,
  onStart,
}: FlowConfirmPageProps) {
  const hostedSteps = flow.filter(isTimedNightStep)
  const setupReminders = getSetupReminders(selection)
  const doppelgangerGuidance = getDoppelgangerGuidance(selection)

  return (
    <AppShell title="确认流程" onBack={onBack}>
      <main className="content-page confirm-page">
        <header className="page-heading">
          <p className="eyebrow">NIGHT SEQUENCE</p>
          <h1>夜晚顺序已就绪</h1>
          <p>
            共 {hostedSteps.length} 个夜间主持阶段。开始前请调好手机音量。
          </p>
        </header>

        <ol className="timeline" aria-label="本局夜晚流程">
          {flow.map((step, index) => (
            <li
              key={step.id}
              className={`timeline__item timeline__item--${step.kind}`}
            >
              <span className="timeline__index">
                {isTimedNightStep(step)
                  ? String(index).padStart(2, '0')
                  : '•'}
              </span>
              <span className="timeline__name">{step.name}</span>
              {isTimedNightStep(step) && (
                <span className="timeline__meta">
                  {step.selectedCount && step.selectedCount > 1
                    ? `${step.selectedCount} 名 · `
                    : ''}
                  {step.duration} 秒
                </span>
              )}
            </li>
          ))}
        </ol>

        {setupReminders.length > 0 && (
          <section className="confirm-note">
            <h2>本局特殊准备</h2>
            <ul>
              {setupReminders.map((item) => (
                <li key={item}>□ {item}</li>
              ))}
            </ul>
          </section>
        )}
        {doppelgangerGuidance.length > 0 && (
          <details className="confirm-note">
            <summary>魔形女本局提示</summary>
            <div className="confirm-note__details">
              {doppelgangerGuidance.map((group) => (
                <p key={group.label}>
                  <strong>{group.label}：</strong>
                  {group.roles.join('、')}
                </p>
              ))}
            </div>
          </details>
        )}

        {hostedSteps.length === 0 && (
          <p className="notice">本局所选角色都不需要夜间唤醒，将直接完成天黑流程。</p>
        )}
      </main>

      <footer className="sticky-action sticky-action--single">
        <Button
          fullWidth
          icon={<Play size={18} fill="currentColor" aria-hidden="true" />}
          onClick={onStart}
        >
          开始主持
        </Button>
      </footer>
    </AppShell>
  )
}
