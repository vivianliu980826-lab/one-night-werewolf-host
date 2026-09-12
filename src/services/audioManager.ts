import {
  getBackgroundMusic,
  ROLE_SOUND_ASSETS_READY,
} from '../config/audio'
import { getHostAudio } from '../config/hostAudio'
import { DEFAULT_SETTINGS, normalizeSettings } from '../config/settings'
import type { HostAudioId, HostSettings } from '../types/game'
import type { HostPhase } from '../hooks/hostFlowMachine'
import { BackgroundMusicPlayer } from './backgroundMusic'
import {
  HostVoiceAudioPlayer,
  type HostVoiceAudioResult,
} from './hostVoiceAudio'
import { RoleSoundPlayer } from './roleSound'
import {
  cancelSpeech,
  pauseSpeech,
  resumeSpeech,
  speak,
  unlockSpeech,
} from './speech'

export type BgmState =
  | 'BGM_STOPPED'
  | 'BGM_NORMAL'
  | 'BGM_DUCKED'
  | 'BGM_ROLE_SOUND'
  | 'BGM_ACTION_MASKING'
  | 'BGM_FADE_OUT'
  | 'BGM_PAUSED'

const FADE_MS = 400
const ROLE_SOUND_GAP_MS = 300

export interface HostVoiceAudioController {
  unlock: () => void
  play: (src: string, volume: number) => Promise<HostVoiceAudioResult>
  pause: () => void
  resume: () => void
  stop: () => void
}

type SpeakFunction = typeof speak

interface AudioManagerDependencies {
  hostVoice?: HostVoiceAudioController
  speak?: SpeakFunction
}

export function bgmStateForPhase(phase: HostPhase): BgmState {
  switch (phase) {
    case 'NIGHT_INTRO_SPEECH':
    case 'ROLE_INTRO_SPEECH':
    case 'ROLE_OUTRO_SPEECH':
      return 'BGM_DUCKED'
    case 'ROLE_INTRO_SOUND':
      return 'BGM_ROLE_SOUND'
    case 'ROLE_ACTION':
      return 'BGM_ACTION_MASKING'
    case 'TRANSITION':
      return 'BGM_NORMAL'
    case 'DAWN_SPEECH':
      return 'BGM_FADE_OUT'
    case 'COMPLETE':
      return 'BGM_STOPPED'
  }
}

export function getBgmTargetVolume(
  volumePercent: number,
  state: BgmState,
) {
  const base = Math.min(1, Math.max(0, volumePercent / 100))

  switch (state) {
    case 'BGM_NORMAL':
      return base
    case 'BGM_DUCKED':
      return base * 0.38
    case 'BGM_ROLE_SOUND':
      return base * 0.5
    case 'BGM_ACTION_MASKING':
      return Math.min(1, base * 1.3)
    case 'BGM_PAUSED':
      return base * 0.2
    case 'BGM_FADE_OUT':
    case 'BGM_STOPPED':
      return 0
  }
}

export class AudioManager {
  private settings: HostSettings = DEFAULT_SETTINGS
  private readonly bgm = new BackgroundMusicPlayer()
  private readonly roleSound = new RoleSoundPlayer()
  private readonly hostVoice: HostVoiceAudioController
  private readonly speakFn: SpeakFunction
  private desiredBgmState: BgmState = 'BGM_STOPPED'
  private currentBgmState: BgmState = 'BGM_STOPPED'
  private paused = false
  private foregroundAttempt = 0
  private roleGapTimer: number | null = null
  private roleGapResolve: (() => void) | null = null
  private audioContext: AudioContext | null = null

  constructor(dependencies: AudioManagerDependencies = {}) {
    this.hostVoice = dependencies.hostVoice ?? new HostVoiceAudioPlayer()
    this.speakFn = dependencies.speak ?? speak
  }

  configure(settings: HostSettings) {
    this.settings = normalizeSettings(settings)
  }

  // 必须由“开始主持”的 click 事件同步调用，以满足移动浏览器的用户手势要求。
  unlockAndStartNight(settings: HostSettings) {
    this.configure(settings)
    this.paused = false
    unlockSpeech()
    this.unlockWebAudio()
    if (ROLE_SOUND_ASSETS_READY) this.roleSound.unlock()
    this.hostVoice.unlock()

    if (!this.settings.bgmEnabled) {
      this.bgm.stop()
      return
    }

    const track = getBackgroundMusic(this.settings.selectedBgm)
    if (!track) return
    this.desiredBgmState = 'BGM_DUCKED'
    this.currentBgmState = 'BGM_DUCKED'
    void this.bgm.start(track).then((started) => {
      if (started && this.currentBgmState !== 'BGM_STOPPED') {
        this.applyBgmState(this.currentBgmState, 500)
      }
    })
  }

  syncPhase(phase: HostPhase) {
    const target = bgmStateForPhase(phase)
    this.desiredBgmState = target

    if (target === 'BGM_STOPPED') {
      this.stopNight()
      return
    }

    if (!this.paused) this.applyBgmState(target)
  }

  async playSpeech(
    text: string,
    hostAudioIds: HostAudioId[] = [],
    ttsSegments?: string[],
    onSegmentStart?: (segment: string) => void,
  ) {
    const attempt = ++this.foregroundAttempt
    cancelSpeech()
    this.roleSound.stop()
    this.hostVoice.stop()
    if (this.desiredBgmState !== 'BGM_FADE_OUT') {
      this.applyBgmState('BGM_DUCKED')
    }

    if (
      this.settings.hostVoiceMode === 'prerecorded' &&
      hostAudioIds.length > 0
    ) {
      for (const id of hostAudioIds) {
        if (attempt !== this.foregroundAttempt) return
        const definition = getHostAudio(id)
        const playback = this.hostVoice.play(
          definition.src,
          this.settings.hostVoiceVolume / 100,
        )
        if (this.paused) window.setTimeout(() => this.hostVoice.pause(), 0)
        const result = await playback
        if (attempt !== this.foregroundAttempt || result === 'stopped') return
        if (result === 'error') {
          onSegmentStart?.(definition.fallbackText)
          await this.playTts(definition.fallbackText)
          if (attempt !== this.foregroundAttempt) return
        }
      }
    } else {
      const segments = ttsSegments?.filter(Boolean) ?? [text]
      for (const segment of segments) {
        if (attempt !== this.foregroundAttempt) return
        onSegmentStart?.(segment)
        await this.playTts(segment)
      }
    }

    if (attempt === this.foregroundAttempt && !this.paused) {
      this.applyBgmState(this.desiredBgmState)
    }
  }

  async playRoleIntro(src: string | null | undefined) {
    if (!ROLE_SOUND_ASSETS_READY) return
    const attempt = ++this.foregroundAttempt
    cancelSpeech()
    this.hostVoice.stop()
    this.roleSound.stop()
    if (!this.settings.roleSoundEnabled || !src) return

    this.applyBgmState('BGM_ROLE_SOUND')
    const result = await this.roleSound.play(
      src,
      this.settings.roleSoundVolume / 100,
    )

    if (result === 'ended' && attempt === this.foregroundAttempt) {
      await this.waitAfterRoleSound()
    }
  }

  pauseAll() {
    if (this.paused) return
    this.paused = true
    pauseSpeech()
    this.hostVoice.pause()
    this.roleSound.pause()
    this.applyBgmState('BGM_PAUSED')
  }

  resumeAll() {
    if (!this.paused) return
    this.paused = false
    resumeSpeech()
    this.hostVoice.resume()
    this.roleSound.resume()
    this.applyBgmState(this.desiredBgmState)
  }

  cancelForeground() {
    this.foregroundAttempt += 1
    this.cancelRoleGap()
    this.roleSound.stop()
    this.hostVoice.stop()
    cancelSpeech()
  }

  async previewSpeech(text: string, settings: HostSettings) {
    this.configure(settings)
    this.stopBackgroundMusicPreview()
    this.cancelForeground()
    await this.speakFn(text, {
      rate: this.settings.speechRate,
      pitch: this.settings.speechPitch,
      selectedVoice: this.settings.selectedVoice,
    })
  }

  async previewRoleSound(src: string | null, settings: HostSettings) {
    this.configure(settings)
    this.stopBackgroundMusicPreview()
    this.cancelForeground()
    if (!ROLE_SOUND_ASSETS_READY) return
    await this.roleSound.play(src, this.settings.roleSoundVolume / 100)
  }

  async previewBackgroundMusic(settings: HostSettings) {
    this.configure(settings)
    this.stopNight()
    const track = getBackgroundMusic(this.settings.selectedBgm)
    if (!track) return false

    const started = await this.bgm.start(track)
    if (!started) return false

    this.desiredBgmState = 'BGM_NORMAL'
    this.currentBgmState = 'BGM_NORMAL'
    this.bgm.fadeTo(this.settings.bgmVolume / 100, 400)
    return true
  }

  stopBackgroundMusicPreview() {
    this.bgm.stop()
    this.desiredBgmState = 'BGM_STOPPED'
    this.currentBgmState = 'BGM_STOPPED'
  }

  stopNight() {
    this.cancelForeground()
    this.paused = false
    this.desiredBgmState = 'BGM_STOPPED'
    this.currentBgmState = 'BGM_STOPPED'
    this.bgm.stop()
  }

  stopAll() {
    this.stopNight()
  }

  getBgmState() {
    return this.currentBgmState
  }

  private applyBgmState(state: BgmState, durationMs = FADE_MS) {
    if (!this.settings.bgmEnabled) {
      this.currentBgmState = 'BGM_STOPPED'
      this.bgm.stop()
      return
    }

    this.currentBgmState = state
    this.bgm.fadeTo(
      getBgmTargetVolume(this.settings.bgmVolume, state),
      durationMs,
    )
  }

  private async playTts(text: string) {
    if (!text) return
    const speech = this.speakFn(text, {
      rate: this.settings.speechRate,
      pitch: this.settings.speechPitch,
      selectedVoice: this.settings.selectedVoice,
    })
    if (this.paused) window.setTimeout(pauseSpeech, 0)
    await speech
  }

  private waitAfterRoleSound() {
    this.cancelRoleGap()
    return new Promise<void>((resolve) => {
      this.roleGapResolve = resolve
      this.roleGapTimer = window.setTimeout(() => {
        this.roleGapTimer = null
        this.roleGapResolve = null
        resolve()
      }, ROLE_SOUND_GAP_MS)
    })
  }

  private cancelRoleGap() {
    if (this.roleGapTimer !== null) window.clearTimeout(this.roleGapTimer)
    this.roleGapTimer = null
    this.roleGapResolve?.()
    this.roleGapResolve = null
  }

  private unlockWebAudio() {
    if (typeof window === 'undefined') return
    const AudioContextClass =
      window.AudioContext ??
      (window as typeof window & { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    if (!AudioContextClass) return

    try {
      this.audioContext ??= new AudioContextClass()
      void this.audioContext.resume().catch(() => undefined)
    } catch {
      // 不支持 Web Audio 时仍可继续使用 TTS 与倒计时。
    }
  }
}

export const audioManager = new AudioManager()
