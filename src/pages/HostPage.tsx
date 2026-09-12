import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Volume2,
} from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { useHostFlow } from '../hooks/useHostFlow'
import type { HostSettings, NightStep } from '../types/game'
import { isTimedNightStep } from '../utils/nightStep'

interface HostPageProps {
  stages: NightStep[]
  settings: HostSettings
  onExit: () => void
  onComplete: () => void
}

const PHASE_LABEL = {
  NIGHT_INTRO_SPEECH: '正在播报天黑提示',
  ROLE_INTRO_SOUND: '正在准备角色阶段',
  ROLE_INTRO_SPEECH: '正在播报开场提示',
  ROLE_ACTION: '正在行动',
  ROLE_OUTRO_SPEECH: '正在播报结束提示',
  TRANSITION: '即将进入下一阶段',
  DAWN_SPEECH: '正在播报天亮提示',
  COMPLETE: '夜晚流程已完成',
} as const

export function HostPage({ stages, settings, onExit, onComplete }: HostPageProps) {
  const host = useHostFlow({ stages, settings, onComplete })
  const stage = host.stage

  if (!stage) return null

  const isTimedStage = isTimedNightStep(stage)
  const progress = isTimedStage && stage.duration > 0
    ? host.remaining / stage.duration
    : 0
  const circumference = 2 * Math.PI * 54
  const offset = circumference * (1 - progress)

  return (
    <AppShell compact className="host-shell">
      <main className="host-page">
        <header className="host-header">
          <button onClick={onExit} className="host-exit" aria-label="退出主持并返回流程确认">
            <ChevronLeft size={20} aria-hidden="true" />
            退出
          </button>
          <span className="host-status">
            <i className={host.isPaused ? 'is-paused' : ''} />
            {host.isPaused ? '已暂停' : PHASE_LABEL[host.phase]}
          </span>
        </header>

        <section className="host-stage" aria-live="polite">
          <p className="host-stage__number">
            第 {host.index + 1} / {stages.length} 阶段
          </p>
          <h1>{stage.name}</h1>
          <p className="host-stage__prompt">“{host.lastPrompt || stage.introText}”</p>

          {isTimedStage ? (
            <div className="countdown" aria-label={`剩余 ${host.remaining} 秒`}>
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle className="countdown__track" cx="60" cy="60" r="54" />
                <circle
                  className="countdown__progress"
                  cx="60"
                  cy="60"
                  r="54"
                  style={{
                    strokeDasharray: circumference,
                    strokeDashoffset: offset,
                  }}
                />
              </svg>
              <strong>{host.remaining}</strong>
              <span>秒</span>
            </div>
          ) : (
            <div className="system-stage-mark" aria-label="系统提示阶段">—</div>
          )}
        </section>

        <footer className="host-controls" aria-label="主持控制">
          <button onClick={host.previous} disabled={host.index === 0}>
            <ChevronLeft size={23} aria-hidden="true" />
            <span>上一步</span>
          </button>
          <button
            className="host-controls__primary"
            onClick={host.togglePause}
            disabled={host.phase === 'COMPLETE'}
          >
            {host.isPaused ? <Play size={23} aria-hidden="true" /> : <Pause size={23} aria-hidden="true" />}
            <span>{host.isPaused ? '继续' : '暂停'}</span>
          </button>
          <button
            onClick={host.replay}
            disabled={host.phase === 'ROLE_INTRO_SOUND'}
          >
            {host.phase === 'ROLE_ACTION' ? <Volume2 size={22} aria-hidden="true" /> : <RotateCcw size={22} aria-hidden="true" />}
            <span>重播语音</span>
          </button>
          <button onClick={host.next}>
            <ChevronRight size={23} aria-hidden="true" />
            <span>下一步</span>
          </button>
        </footer>
      </main>
    </AppShell>
  )
}
