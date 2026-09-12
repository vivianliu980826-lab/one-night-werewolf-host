export interface SpeechOptions {
  rate: number
  pitch: number
  selectedVoice: string | null
}

export interface SpeechVoiceOption {
  id: string
  name: string
  lang: string
  isDefault: boolean
}

interface ActiveSpeech {
  finish: () => void
  checkSafety: () => void
  safetyTimer?: number
  safetyRemaining: number
  safetyStartedAt: number
  idleChecks: number
  paused: boolean
}

let activeSpeech: ActiveSpeech | null = null

function getSynthesis() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
    ? window.speechSynthesis
    : null
}

function voiceId(voice: SpeechSynthesisVoice) {
  return voice.voiceURI || `${voice.name}::${voice.lang}`
}

function isChineseVoice(voice: SpeechSynthesisVoice) {
  return /^zh(?:-|$)/i.test(voice.lang)
}

export function chooseSpeechVoice(
  voices: SpeechSynthesisVoice[],
  selectedVoice: string | null,
) {
  if (selectedVoice) {
    const saved = voices.find((voice) => voiceId(voice) === selectedVoice)
    if (saved) return saved
  }

  return (
    voices.find((voice) => voice.lang.toLowerCase() === 'zh-cn') ??
    voices.find((voice) => voice.lang.toLowerCase() === 'zh-tw') ??
    voices.find((voice) => voice.lang.toLowerCase() === 'zh-hk') ??
    voices.find(isChineseVoice) ??
    voices.find((voice) => voice.default) ??
    voices[0]
  )
}

export function getSpeechVoices(): SpeechVoiceOption[] {
  const voices = getSynthesis()?.getVoices() ?? []
  const chinese = voices.filter(isChineseVoice)
  const visible = chinese.length > 0 ? chinese : voices

  return visible.map((voice) => ({
    id: voiceId(voice),
    name: voice.name,
    lang: voice.lang,
    isDefault: voice.default,
  }))
}

export function subscribeToSpeechVoices(
  listener: (voices: SpeechVoiceOption[]) => void,
) {
  const synthesis = getSynthesis()
  listener(getSpeechVoices())
  if (!synthesis) return () => undefined

  const handleVoicesChanged = () => listener(getSpeechVoices())
  if (typeof synthesis.addEventListener === 'function') {
    synthesis.addEventListener('voiceschanged', handleVoicesChanged)
    return () =>
      synthesis.removeEventListener('voiceschanged', handleVoicesChanged)
  }

  const previous = synthesis.onvoiceschanged
  synthesis.onvoiceschanged = handleVoicesChanged
  return () => {
    if (synthesis.onvoiceschanged === handleVoicesChanged) {
      synthesis.onvoiceschanged = previous
    }
  }
}

export function unlockSpeech() {
  const synthesis = getSynthesis()
  synthesis?.resume()
  // iOS 上首次读取可能为空；voiceschanged 会在声线就绪后更新设置页。
  synthesis?.getVoices()
}

export function canResolveSpeechSafetyCheck(queue: {
  speaking: boolean
  pending: boolean
}) {
  return !queue.speaking && !queue.pending
}

function scheduleSafetyCheck(active: ActiveSpeech) {
  active.safetyStartedAt = Date.now()
  active.safetyTimer = window.setTimeout(
    active.checkSafety,
    active.safetyRemaining,
  )
}

export function cancelSpeech() {
  const synthesis = getSynthesis()
  const current = activeSpeech
  activeSpeech = null
  if (current?.safetyTimer) window.clearTimeout(current.safetyTimer)
  current?.finish()
  synthesis?.cancel()
  if (synthesis?.paused) synthesis.resume()
}

// 统一 TTS 入口。保险检查只有在语音队列持续空闲时才会补偿缺失的 onend。
export function speak(text: string, options: SpeechOptions): Promise<void> {
  cancelSpeech()

  const synthesis = getSynthesis()
  if (!synthesis || typeof SpeechSynthesisUtterance === 'undefined' || !text) {
    return Promise.resolve()
  }

  return new Promise((resolve) => {
    let settled = false
    const rate = Math.max(0.1, options.rate)
    const initialSafetyMs = Math.max(
      10000,
      Math.min(60000, (text.length * 650) / Math.max(rate, 0.8) + 5000),
    )
    const active: ActiveSpeech = {
      safetyRemaining: initialSafetyMs,
      safetyStartedAt: Date.now(),
      idleChecks: 0,
      paused: false,
      finish: () => {
        if (settled) return
        settled = true
        if (active.safetyTimer) window.clearTimeout(active.safetyTimer)
        if (activeSpeech === active) activeSpeech = null
        resolve()
      },
      checkSafety: () => {
        if (settled || activeSpeech !== active || active.paused) return
        const currentSynthesis = getSynthesis()

        if (currentSynthesis && !canResolveSpeechSafetyCheck(currentSynthesis)) {
          active.idleChecks = 0
          active.safetyRemaining = 1000
          scheduleSafetyCheck(active)
          return
        }

        // 连续两次确认队列空闲，避免 speaking 短暂误报 false 时提前推进。
        if (active.idleChecks < 1) {
          active.idleChecks += 1
          active.safetyRemaining = 1000
          scheduleSafetyCheck(active)
          return
        }

        active.finish()
      },
    }

    activeSpeech = active
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'zh-CN'
    utterance.rate = rate
    utterance.pitch = options.pitch
    utterance.volume = 1

    const voice = chooseSpeechVoice(
      synthesis.getVoices(),
      options.selectedVoice,
    )
    if (voice) {
      utterance.voice = voice
      utterance.lang = voice.lang
    }

    utterance.onend = active.finish
    utterance.onerror = active.finish

    try {
      synthesis.speak(utterance)
      scheduleSafetyCheck(active)
    } catch {
      active.finish()
    }
  })
}

export function pauseSpeech() {
  getSynthesis()?.pause()
  const active = activeSpeech
  if (!active || active.paused) return

  active.paused = true
  if (active.safetyTimer) {
    window.clearTimeout(active.safetyTimer)
    active.safetyTimer = undefined
    active.safetyRemaining = Math.max(
      0,
      active.safetyRemaining - (Date.now() - active.safetyStartedAt),
    )
  }
}

export function resumeSpeech() {
  getSynthesis()?.resume()
  const active = activeSpeech
  if (!active || !active.paused) return

  active.paused = false
  scheduleSafetyCheck(active)
}
