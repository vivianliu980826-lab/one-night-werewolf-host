export type RoleSoundResult = 'ended' | 'error' | 'skipped'

const SILENT_UNLOCK_AUDIO =
  'data:audio/wav;base64,UklGRisAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQcAAACAgICAgICA'

interface ActiveRoleSound {
  finish: (result: RoleSoundResult) => void
  safetyTimer?: number
  safetyRemaining: number
  safetyStartedAt: number
  paused: boolean
}

function createAudioElement() {
  return typeof Audio === 'undefined' ? null : new Audio()
}

export class RoleSoundPlayer {
  private readonly audio: HTMLAudioElement | null
  private active: ActiveRoleSound | null = null

  constructor(audio = createAudioElement()) {
    this.audio = audio
    if (this.audio) {
      this.audio.preload = 'auto'
    }
  }

  // 在“开始主持”的用户手势内让共享 audio 元素完成一次静音播放授权。
  unlock() {
    if (!this.audio || this.active) return
    const audio = this.audio
    audio.muted = true
    audio.src = SILENT_UNLOCK_AUDIO
    audio.load()
    void audio
      .play()
      .catch(() => undefined)
      .finally(() => {
        if (this.active || audio.src !== SILENT_UNLOCK_AUDIO) return
        audio.pause()
        audio.removeAttribute('src')
        audio.load()
        audio.muted = false
      })
  }

  play(src: string | null | undefined, volume: number): Promise<RoleSoundResult> {
    this.stop()
    if (!this.audio || !src) return Promise.resolve('skipped')
    const audio = this.audio
    audio.muted = false

    return new Promise((resolve) => {
      let settled = false
      const active: ActiveRoleSound = {
        safetyRemaining: 15000,
        safetyStartedAt: Date.now(),
        paused: false,
        finish: (result) => {
          if (settled) return
          settled = true
          if (active.safetyTimer) globalThis.clearTimeout(active.safetyTimer)
          audio.removeEventListener('ended', handleEnded)
          audio.removeEventListener('error', handleError)
          if (this.active === active) this.active = null
          resolve(result)
        },
      }
      const handleEnded = () => active.finish('ended')
      const handleError = () => active.finish('error')

      this.active = active
      audio.src = src
      audio.volume = Math.min(1, Math.max(0, volume))
      audio.currentTime = 0
      audio.addEventListener('ended', handleEnded)
      audio.addEventListener('error', handleError)
      audio.load()

      void audio.play().catch(() => active.finish('error'))
      this.scheduleSafety(active)
    })
  }

  pause() {
    const active = this.active
    if (!active || active.paused) return
    active.paused = true
    this.audio?.pause()
    if (active.safetyTimer) {
      globalThis.clearTimeout(active.safetyTimer)
      active.safetyTimer = undefined
      active.safetyRemaining = Math.max(
        0,
        active.safetyRemaining - (Date.now() - active.safetyStartedAt),
      )
    }
  }

  resume() {
    const active = this.active
    if (!active || !active.paused) return
    active.paused = false
    void this.audio?.play().catch(() => active.finish('error'))
    this.scheduleSafety(active)
  }

  stop() {
    const active = this.active
    this.active = null
    if (active?.safetyTimer) globalThis.clearTimeout(active.safetyTimer)
    this.audio?.pause()
    active?.finish('skipped')
  }

  private scheduleSafety(active: ActiveRoleSound) {
    active.safetyStartedAt = Date.now()
    active.safetyTimer = globalThis.setTimeout(() => {
      if (this.active === active && !active.paused) active.finish('error')
    }, active.safetyRemaining)
  }
}
