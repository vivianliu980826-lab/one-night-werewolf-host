import type { BackgroundMusicDefinition } from '../config/audio'

type Timer = ReturnType<typeof setInterval>

function createAudioElement() {
  return typeof Audio === 'undefined' ? null : new Audio()
}

export class BackgroundMusicPlayer {
  private readonly audio: HTMLAudioElement | null
  private fadeTimer: Timer | null = null
  private source = ''
  private shouldLoop = false

  private readonly handleEnded = () => {
    if (!this.audio || !this.shouldLoop) return

    // loop 属性是主机制；部分移动浏览器仍可能发出 ended，使用同一实例原位续播。
    this.audio.loop = true
    try {
      this.audio.currentTime = 0
    } catch {
      // 媒体状态尚不可寻址时直接调用 play，浏览器会从开头继续。
    }
    void this.audio.play().catch(() => undefined)
  }

  constructor(audio = createAudioElement()) {
    this.audio = audio
    if (this.audio) {
      this.audio.loop = true
      this.audio.setAttribute('loop', '')
      this.audio.preload = 'auto'
      this.audio.addEventListener('ended', this.handleEnded)
    }
  }

  async start(track: BackgroundMusicDefinition): Promise<boolean> {
    if (!this.audio) return false
    this.cancelFade()
    this.shouldLoop = true

    if (this.source !== track.src) {
      this.audio.pause()
      this.source = track.src
      this.audio.src = track.src
      this.audio.load()
    }

    this.audio.loop = true
    this.audio.setAttribute('loop', '')
    this.audio.volume = 0
    try {
      await this.audio.play()
      return true
    } catch {
      this.shouldLoop = false
      // 文件缺失、格式不支持或 autoplay 被阻止都不能阻塞主持流程。
      return false
    }
  }

  fadeTo(targetVolume: number, durationMs = 400) {
    if (!this.audio) return
    this.cancelFade()
    const target = Math.min(1, Math.max(0, targetVolume))
    const start = this.audio.volume

    if (durationMs <= 0 || Math.abs(target - start) < 0.005) {
      this.audio.volume = target
      return
    }

    const startedAt = Date.now()
    this.fadeTimer = setInterval(() => {
      if (!this.audio) return
      const progress = Math.min(1, (Date.now() - startedAt) / durationMs)
      this.audio.volume = start + (target - start) * progress
      if (progress >= 1) this.cancelFade()
    }, 40)
  }

  stop() {
    this.cancelFade()
    if (!this.audio) return
    this.shouldLoop = false
    this.audio.pause()
    try {
      this.audio.currentTime = 0
    } catch {
      // 尚未加载元数据时部分浏览器不允许设置 currentTime。
    }
    this.audio.volume = 0
  }

  private cancelFade() {
    if (this.fadeTimer) clearInterval(this.fadeTimer)
    this.fadeTimer = null
  }
}
