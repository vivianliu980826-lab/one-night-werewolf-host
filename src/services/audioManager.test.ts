import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS } from '../config/settings'
import { ROLE_SOUND_ASSETS_READY } from '../config/audio'
import {
  AudioManager,
  bgmStateForPhase,
  getBgmTargetVolume,
  type HostVoiceAudioController,
} from './audioManager'
import type { HostVoiceAudioResult } from './hostVoiceAudio'
import type { SpeechOptions } from './speech'

class FakeHostVoice implements HostVoiceAudioController {
  playCalls: Array<{ src: string; volume: number }> = []
  pauseCount = 0
  resumeCount = 0
  stopCount = 0
  unlockCount = 0
  result: HostVoiceAudioResult = 'ended'
  pendingResolver: ((result: HostVoiceAudioResult) => void) | null = null
  shouldWait = false

  unlock() {
    this.unlockCount += 1
  }

  play(src: string, volume: number) {
    this.playCalls.push({ src, volume })
    if (!this.shouldWait) return Promise.resolve(this.result)
    return new Promise<HostVoiceAudioResult>((resolve) => {
      this.pendingResolver = resolve
    })
  }

  pause() {
    this.pauseCount += 1
  }

  resume() {
    this.resumeCount += 1
  }

  stop() {
    this.stopCount += 1
    this.finish('stopped')
  }

  finish(result: HostVoiceAudioResult = 'ended') {
    this.pendingResolver?.(result)
    this.pendingResolver = null
  }
}

function createSpeechSpy() {
  const calls: Array<{ text: string; options: SpeechOptions }> = []
  return {
    calls,
    speak: (text: string, options: SpeechOptions) => {
      calls.push({ text, options })
      return Promise.resolve()
    },
  }
}

describe('AudioManager BGM 状态', () => {
  it('ACTION 使用遮音音量，OUTRO 使用 ducking 音量', () => {
    expect(bgmStateForPhase('ROLE_ACTION')).toBe('BGM_ACTION_MASKING')
    expect(bgmStateForPhase('ROLE_OUTRO_SPEECH')).toBe('BGM_DUCKED')
    expect(getBgmTargetVolume(30, 'BGM_ACTION_MASKING')).toBeCloseTo(0.39)
    expect(getBgmTargetVolume(30, 'BGM_DUCKED')).toBeCloseTo(0.114)
  })

  it('角色音效和天亮分别使用角色 ducking 与淡出状态', () => {
    expect(bgmStateForPhase('ROLE_INTRO_SOUND')).toBe('BGM_ROLE_SOUND')
    expect(bgmStateForPhase('DAWN_SPEECH')).toBe('BGM_FADE_OUT')
    expect(bgmStateForPhase('COMPLETE')).toBe('BGM_STOPPED')
  })

  it('主持生命周期依次应用淡入、ducking、遮音、暂停、淡出和停止状态', () => {
    const manager = new AudioManager()
    manager.configure(DEFAULT_SETTINGS)

    manager.syncPhase('NIGHT_INTRO_SPEECH')
    expect(manager.getBgmState()).toBe('BGM_DUCKED')
    manager.syncPhase('ROLE_ACTION')
    expect(manager.getBgmState()).toBe('BGM_ACTION_MASKING')
    manager.pauseAll()
    expect(manager.getBgmState()).toBe('BGM_PAUSED')
    manager.resumeAll()
    expect(manager.getBgmState()).toBe('BGM_ACTION_MASKING')
    manager.syncPhase('DAWN_SPEECH')
    expect(manager.getBgmState()).toBe('BGM_FADE_OUT')
    manager.syncPhase('COMPLETE')
    expect(manager.getBgmState()).toBe('BGM_STOPPED')
  })

  it('背景音乐关闭时不影响 phase 同步且保持停止', () => {
    const manager = new AudioManager()
    manager.configure({ ...DEFAULT_SETTINGS, bgmEnabled: false })
    manager.syncPhase('ROLE_ACTION')
    expect(manager.getBgmState()).toBe('BGM_STOPPED')
  })

  it('角色音效关闭或路径为空时会安全跳过', async () => {
    const manager = new AudioManager()
    manager.configure({ ...DEFAULT_SETTINGS, roleSoundEnabled: false })
    await expect(manager.playRoleIntro('/audio/roles/werewolf.mp3')).resolves.toBeUndefined()
    manager.configure(DEFAULT_SETTINGS)
    await expect(manager.playRoleIntro(null)).resolves.toBeUndefined()
  })

  it('角色音效素材未就绪时 ROLE_INTRO_SOUND 始终安全跳过', async () => {
    expect(ROLE_SOUND_ASSETS_READY).toBe(false)
    const manager = new AudioManager()
    manager.configure({ ...DEFAULT_SETTINGS, roleSoundEnabled: true })
    await expect(
      manager.playRoleIntro('/audio/roles/werewolf.mp3'),
    ).resolves.toBeUndefined()
  })
})

describe('AudioManager 预生成主持语音', () => {
  it('没有正式 MP3 的动态步骤直接使用系统 TTS', async () => {
    const hostVoice = new FakeHostVoice()
    const speech = createSpeechSpy()
    const manager = new AudioManager({ hostVoice, speak: speech.speak })
    manager.configure(DEFAULT_SETTINGS)

    await manager.playSpeech('动态主持提示。', [])

    expect(hostVoice.playCalls).toHaveLength(0)
    expect(speech.calls.map((call) => call.text)).toEqual(['动态主持提示。'])
  })

  it('prerecorded 模式优先播放 MP3，并使用独立主持音量', async () => {
    const hostVoice = new FakeHostVoice()
    const speech = createSpeechSpy()
    const manager = new AudioManager({ hostVoice, speak: speech.speak })
    manager.configure({
      ...DEFAULT_SETTINGS,
      hostVoiceMode: 'prerecorded',
      hostVoiceVolume: 75,
    })

    await manager.playSpeech('预言家请睁眼。', ['seer-intro'])

    expect(hostVoice.playCalls).toEqual([
      { src: '/audio/host/seer-intro.mp3', volume: 0.75 },
    ])
    expect(speech.calls).toHaveLength(0)
  })

  it('多段正式主持音频严格按配置顺序播放', async () => {
    const hostVoice = new FakeHostVoice()
    const manager = new AudioManager({ hostVoice })
    manager.configure(DEFAULT_SETTINGS)

    await manager.playSpeech('魔形女爪牙条件主持', [
      'doppelganger-minion-check',
      'doppelganger-minion-wolves',
    ])

    expect(hostVoice.playCalls.map((call) => call.src)).toEqual([
      '/audio/host/doppelganger-minion-check.mp3',
      '/audio/host/doppelganger-minion-wolves.mp3',
    ])
  })

  it('MP3 ended 前主持 Promise 不完成，结束后才允许状态机推进', async () => {
    const hostVoice = new FakeHostVoice()
    hostVoice.shouldWait = true
    const manager = new AudioManager({ hostVoice })
    manager.configure(DEFAULT_SETTINGS)
    let completed = false
    const playback = manager
      .playSpeech('狼人请睁眼。', ['werewolf-intro'])
      .then(() => {
        completed = true
      })

    await Promise.resolve()
    expect(completed).toBe(false)
    hostVoice.finish('ended')
    await playback
    expect(completed).toBe(true)
  })

  it('MP3 加载或播放失败时自动播放同一段 TTS fallback', async () => {
    const hostVoice = new FakeHostVoice()
    hostVoice.result = 'error'
    const speech = createSpeechSpy()
    const manager = new AudioManager({ hostVoice, speak: speech.speak })
    manager.configure(DEFAULT_SETTINGS)

    await manager.playSpeech('页面完整台词', ['seer-outro'])

    expect(speech.calls.map((call) => call.text)).toEqual(['预言家请闭眼。'])
  })

  it('tts 模式完全绕过 MP3，并保留当前语速与音调', async () => {
    const hostVoice = new FakeHostVoice()
    const speech = createSpeechSpy()
    const manager = new AudioManager({ hostVoice, speak: speech.speak })
    manager.configure({
      ...DEFAULT_SETTINGS,
      hostVoiceMode: 'tts',
      speechRate: 1.4,
      speechPitch: 0.9,
    })

    await manager.playSpeech('系统主持词', ['night-intro'])

    expect(hostVoice.playCalls).toHaveLength(0)
    expect(speech.calls[0]).toMatchObject({
      text: '系统主持词',
      options: { rate: 1.4, pitch: 0.9 },
    })
  })

  it('动态步骤没有正式 MP3 时在 prerecorded 模式直接使用 TTS', async () => {
    const hostVoice = new FakeHostVoice()
    const speech = createSpeechSpy()
    const manager = new AudioManager({ hostVoice, speak: speech.speak })
    manager.configure({
      ...DEFAULT_SETTINGS,
      hostVoiceMode: 'prerecorded',
    })

    await manager.playSpeech('动态条件主持。', [])

    expect(hostVoice.playCalls).toHaveLength(0)
    expect(speech.calls.map((call) => call.text)).toEqual([
      '动态条件主持。',
    ])
  })

  it('三段 MP3 全部 ended 前 Promise 不完成，且 BGM 始终 ducked', async () => {
    const hostVoice = new FakeHostVoice()
    hostVoice.shouldWait = true
    const manager = new AudioManager({ hostVoice })
    manager.configure(DEFAULT_SETTINGS)
    manager.syncPhase('ROLE_INTRO_SPEECH')
    let completed = false

    const playback = manager
      .playSpeech('预言家组合主持', [
        'seer-intro',
        'shield-rule',
        'extra-center-wolf-option',
      ])
      .then(() => {
        completed = true
      })

    await Promise.resolve()
    expect(hostVoice.playCalls.map((call) => call.src)).toEqual([
      '/audio/host/seer-intro.mp3',
    ])
    expect(manager.getBgmState()).toBe('BGM_DUCKED')
    expect(completed).toBe(false)

    hostVoice.finish()
    await Promise.resolve()
    await Promise.resolve()
    expect(hostVoice.playCalls.map((call) => call.src)).toEqual([
      '/audio/host/seer-intro.mp3',
      '/audio/host/shield-rule.mp3',
    ])
    expect(manager.getBgmState()).toBe('BGM_DUCKED')
    expect(completed).toBe(false)

    hostVoice.finish()
    await Promise.resolve()
    await Promise.resolve()
    expect(hostVoice.playCalls.map((call) => call.src)).toEqual([
      '/audio/host/seer-intro.mp3',
      '/audio/host/shield-rule.mp3',
      '/audio/host/extra-center-wolf-option.mp3',
    ])
    expect(manager.getBgmState()).toBe('BGM_DUCKED')
    expect(completed).toBe(false)

    hostVoice.finish()
    await playback
    expect(completed).toBe(true)
    expect(manager.getBgmState()).toBe('BGM_DUCKED')
  })

  it('多段 MP3 暂停和恢复停留在当前 segment', async () => {
    const hostVoice = new FakeHostVoice()
    hostVoice.shouldWait = true
    const manager = new AudioManager({ hostVoice })
    manager.configure(DEFAULT_SETTINGS)
    const playback = manager.playSpeech('组合主持', [
      'seer-intro',
      'shield-rule',
    ])
    await Promise.resolve()

    manager.pauseAll()
    manager.resumeAll()
    expect(hostVoice.pauseCount).toBe(1)
    expect(hostVoice.resumeCount).toBe(1)
    expect(hostVoice.playCalls).toHaveLength(1)

    hostVoice.finish()
    await Promise.resolve()
    await Promise.resolve()
    expect(hostVoice.playCalls).toHaveLength(2)
    hostVoice.finish()
    await playback
  })

  it('重新调用完整组合会从 segment 1 开始并取消旧队列', async () => {
    const hostVoice = new FakeHostVoice()
    hostVoice.shouldWait = true
    const manager = new AudioManager({ hostVoice })
    manager.configure(DEFAULT_SETTINGS)
    const segments = ['seer-intro', 'shield-rule'] as const

    const first = manager.playSpeech('组合主持', [...segments])
    await Promise.resolve()
    const replay = manager.playSpeech('组合主持', [...segments])
    await first
    await Promise.resolve()

    expect(hostVoice.playCalls.map((call) => call.src)).toEqual([
      '/audio/host/seer-intro.mp3',
      '/audio/host/seer-intro.mp3',
    ])
    hostVoice.finish()
    await Promise.resolve()
    await Promise.resolve()
    hostVoice.finish()
    await replay
  })

  it('next/previous 取消当前 segment 后不会继续旧队列', async () => {
    const hostVoice = new FakeHostVoice()
    hostVoice.shouldWait = true
    const manager = new AudioManager({ hostVoice })
    manager.configure(DEFAULT_SETTINGS)

    const oldPlayback = manager.playSpeech('旧角色组合', [
      'seer-intro',
      'shield-rule',
      'extra-center-wolf-option',
    ])
    await Promise.resolve()
    manager.cancelForeground()
    await oldPlayback

    expect(hostVoice.playCalls.map((call) => call.src)).toEqual([
      '/audio/host/seer-intro.mp3',
    ])
    expect(hostVoice.stopCount).toBeGreaterThan(0)
  })

  it('MP3 与 TTS fallback 混合 segment 会继续后续 MP3', async () => {
    const hostVoice = new FakeHostVoice()
    let call = 0
    hostVoice.play = (src: string, volume: number) => {
      hostVoice.playCalls.push({ src, volume })
      call += 1
      return Promise.resolve<HostVoiceAudioResult>(
        call === 2 ? 'error' : 'ended',
      )
    }
    const speech = createSpeechSpy()
    const manager = new AudioManager({ hostVoice, speak: speech.speak })
    manager.configure(DEFAULT_SETTINGS)

    await manager.playSpeech('组合主持', [
      'seer-intro',
      'shield-rule',
      'extra-center-wolf-option',
    ])

    expect(hostVoice.playCalls).toHaveLength(3)
    expect(speech.calls.map((item) => item.text)).toEqual([
      '有护盾的身份牌不能被查看、移动或放置神器。',
    ])
  })

  it('狼人短句按顺序完成，全部结束前主持 Promise 不完成', async () => {
    const hostVoice = new FakeHostVoice()
    const calls: string[] = []
    const started: string[] = []
    const resolvers: Array<() => void> = []
    const manager = new AudioManager({
      hostVoice,
      speak: (text) => {
        calls.push(text)
        return new Promise<void>((resolve) => resolvers.push(resolve))
      },
    })
    manager.configure(DEFAULT_SETTINGS)
    let completed = false

    const playback = manager
      .playSpeech(
        '狼人阶段摘要',
        [],
        ['狼人请睁眼。', '狼人确认彼此。', '孤狼可以查看中央牌。'],
        (segment) => started.push(segment),
      )
      .then(() => {
        completed = true
      })

    await Promise.resolve()
    expect(calls).toEqual(['狼人请睁眼。'])
    expect(completed).toBe(false)

    resolvers.shift()?.()
    await Promise.resolve()
    await Promise.resolve()
    expect(calls).toEqual(['狼人请睁眼。', '狼人确认彼此。'])
    expect(completed).toBe(false)

    resolvers.shift()?.()
    await Promise.resolve()
    await Promise.resolve()
    expect(calls).toEqual([
      '狼人请睁眼。',
      '狼人确认彼此。',
      '孤狼可以查看中央牌。',
    ])
    expect(completed).toBe(false)

    resolvers.shift()?.()
    await playback
    expect(completed).toBe(true)
    expect(started).toEqual(calls)
  })

  it('主持 MP3 播放时保持 BGM ducking，暂停和继续不重新播放', async () => {
    const hostVoice = new FakeHostVoice()
    hostVoice.shouldWait = true
    const manager = new AudioManager({ hostVoice })
    manager.configure(DEFAULT_SETTINGS)
    manager.syncPhase('ROLE_INTRO_SPEECH')
    const playback = manager.playSpeech('狼人请睁眼。', ['werewolf-intro'])
    let completed = false
    void playback.then(() => {
      completed = true
    })
    await Promise.resolve()

    expect(manager.getBgmState()).toBe('BGM_DUCKED')
    manager.pauseAll()
    await Promise.resolve()
    expect(completed).toBe(false)
    expect(hostVoice.pauseCount).toBe(1)
    expect(manager.getBgmState()).toBe('BGM_PAUSED')
    manager.resumeAll()
    expect(hostVoice.resumeCount).toBe(1)
    expect(hostVoice.playCalls).toHaveLength(1)

    hostVoice.finish('ended')
    await playback
    expect(completed).toBe(true)
  })

  it('下一步取消旧主持 MP3，迟到结果不会恢复旧流程音频状态', async () => {
    const hostVoice = new FakeHostVoice()
    hostVoice.shouldWait = true
    const manager = new AudioManager({ hostVoice })
    manager.configure(DEFAULT_SETTINGS)
    const oldPlayback = manager.playSpeech('狼人', ['werewolf-intro'])
    await Promise.resolve()

    manager.cancelForeground()
    hostVoice.finish('ended')
    await oldPlayback

    expect(hostVoice.stopCount).toBeGreaterThan(0)
  })
})
