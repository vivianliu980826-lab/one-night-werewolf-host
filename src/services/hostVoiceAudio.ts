export type HostVoiceAudioResult = 'ended' | 'error' | 'stopped'

const SILENT_UNLOCK_AUDIO =
  'data:audio/wav;base64,UklGRisAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQcAAACAgICAgICA'

interface ActiveHostVoice {
  finish: (result: HostVoiceAudioResult) => void
  loadTimer?: number
  endTimer?: number
  paused: boolean
  started: boolean
}

function createAudioElement() {
  return typeof Audio === 'undefined' ? null : new Audio()
}

export class HostVoiceAudioPlayer {
  private readonly audio: HTMLAudioElement | null
  private active: ActiveHostVoice | null = null

  constructor(audio = createAudioElement()) {
    this.audio = audio
    if (this.audio) this.audio.preload = 'auto'
  }

  // 与角色音效一样，在“开始主持”的用户手势内解锁共享 audio 元素。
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

  play(src: string, volume: number): Promise<HostVoiceAudioResult> {
    this.stop()
    if (!this.audio || !src) return Promise.resolve('error')
    const audio = this.audio
    audio.muted = false

    return new Promise((resolve) => {
      let settled = false
      const active: ActiveHostVoice = {
        paused: false,
        started: false,
        finish: (result) => {
          if (settled) return
          settled = true
          this.clearTimers(active)
          audio.removeEventListener('ended', handleEnded)
          audio.removeEventListener('error', handleError)
          audio.removeEventListener('abort', handleError)
          audio.removeEventListener('loadedmetadata', handleMetadata)
          if (this.active === active) this.active = null
          resolve(result)
        },
      }
      const handleEnded = () => active.finish('ended')
      const handleError = () => active.finish('error')
      const handleMetadata = () => this.scheduleEndSafety(active)

      this.active = active
      audio.src = src
      audio.volume = Math.min(1, Math.max(0, volume))
      audio.currentTime = 0
      audio.addEventListener('ended', handleEnded)
      audio.addEventListener('error', handleError)
      audio.addEventListener('abort', handleError)
      audio.addEventListener('loadedmetadata', handleMetadata)
      audio.load()

      this.scheduleLoadSafety(active)
      this.startPlayback(active)
    })
  }

  pause() {
    const active = this.active
    if (!active || active.paused) return
    active.paused = true
    this.audio?.pause()
    this.clearTimers(active)
  }

  resume() {
    const active = this.active
    if (!active || !active.paused) return
    active.paused = false
    if (!active.started) this.scheduleLoadSafety(active)
    this.startPlayback(active)
  }

  stop() {
    const active = this.active
    this.active = null
    if (active) this.clearTimers(active)
    this.audio?.pause()
    active?.finish('stopped')
  }

  private startPlayback(active: ActiveHostVoice) {
    const audio = this.audio
    if (!audio || this.active !== active) return

    void audio.play().then(
      () => {
        if (this.active !== active) return
        active.started = true
        if (active.loadTimer) globalThis.clearTimeout(active.loadTimer)
        active.loadTimer = undefined
        if (active.paused) audio.pause()
        else this.scheduleEndSafety(active)
      },
      () => active.finish('error'),
    )
  }

  // 只限制“无法开始加载”的等待；音频开始后绝不按固定时长推进流程。
  private scheduleLoadSafety(active: ActiveHostVoice) {
    if (active.paused || active.started) return
    if (active.loadTimer) globalThis.clearTimeout(active.loadTimer)
    active.loadTimer = globalThis.setTimeout(() => {
      if (this.active === active && !active.paused && !active.started) {
        active.finish('error')
      }
    }, 10000)
  }

  // 保险上限来自媒体自身 duration，而不是猜测主持语音长度。
  private scheduleEndSafety(active: ActiveHostVoice) {
    const audio = this.audio
    if (!audio || this.active !== active || active.paused || !active.started) {
      return
    }
    if (active.endTimer) globalThis.clearTimeout(active.endTimer)
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return
    const remainingMs = Math.max(0, audio.duration - audio.currentTime) * 1000
    active.endTimer = globalThis.setTimeout(
      () => {
        if (this.active === active && !active.paused) active.finish('error')
      },
      remainingMs + 5000,
    )
  }

  private clearTimers(active: ActiveHostVoice) {
    if (active.loadTimer) globalThis.clearTimeout(active.loadTimer)
    if (active.endTimer) globalThis.clearTimeout(active.endTimer)
    active.loadTimer = undefined
    active.endTimer = undefined
  }
}
