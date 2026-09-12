import { describe, expect, it } from 'vitest'
import { HostVoiceAudioPlayer } from './hostVoiceAudio'

class FakeAudio {
  preload = ''
  volume = 1
  currentTime = 0
  duration = 5
  muted = false
  pauseCount = 0
  playCount = 0
  loadCount = 0
  rejectPlay = false
  private sourceValue = ''
  sourceSetCount = 0
  private listeners = new Map<string, Set<() => void>>()

  set src(value: string) {
    this.sourceValue = value
    this.sourceSetCount += 1
  }

  get src() {
    return this.sourceValue
  }

  play() {
    this.playCount += 1
    return this.rejectPlay
      ? Promise.reject(new Error('audio failed'))
      : Promise.resolve()
  }

  pause() {
    this.pauseCount += 1
  }

  load() {
    this.loadCount += 1
  }

  removeAttribute() {}

  addEventListener(type: string, listener: () => void) {
    const listeners = this.listeners.get(type) ?? new Set()
    listeners.add(listener)
    this.listeners.set(type, listeners)
  }

  removeEventListener(type: string, listener: () => void) {
    this.listeners.get(type)?.delete(listener)
  }

  emit(type: string) {
    this.listeners.get(type)?.forEach((listener) => listener())
  }
}

describe('预生成主持语音播放器', () => {
  it('必须等到真实 ended 才完成播放 Promise', async () => {
    const audio = new FakeAudio()
    const player = new HostVoiceAudioPlayer(
      audio as unknown as HTMLAudioElement,
    )
    let completed = false
    const playback = player
      .play('/audio/host/seer-intro.mp3', 1)
      .then((result) => {
        completed = true
        return result
      })

    await Promise.resolve()
    expect(completed).toBe(false)
    audio.emit('ended')
    await expect(playback).resolves.toBe('ended')
  })

  it('播放失败会返回 error 供 AudioManager 回退 TTS', async () => {
    const audio = new FakeAudio()
    audio.rejectPlay = true
    const player = new HostVoiceAudioPlayer(
      audio as unknown as HTMLAudioElement,
    )

    await expect(
      player.play('/audio/host/missing.mp3', 1),
    ).resolves.toBe('error')
  })

  it('文件缺失触发媒体 error 事件时返回 error', async () => {
    const audio = new FakeAudio()
    const player = new HostVoiceAudioPlayer(
      audio as unknown as HTMLAudioElement,
    )
    const playback = player.play('/audio/host/not-found.mp3', 1)

    audio.emit('error')
    await expect(playback).resolves.toBe('error')
  })

  it('暂停和继续保持来源与播放位置，不从头创建新音频', async () => {
    const audio = new FakeAudio()
    const player = new HostVoiceAudioPlayer(
      audio as unknown as HTMLAudioElement,
    )
    const playback = player.play('/audio/host/robber-intro.mp3', 0.8)
    await Promise.resolve()
    audio.currentTime = 2.5

    player.pause()
    player.resume()
    expect(audio.currentTime).toBe(2.5)
    expect(audio.sourceSetCount).toBe(1)

    audio.emit('ended')
    await expect(playback).resolves.toBe('ended')
    expect(audio.playCount).toBe(2)
  })

  it('重播会停止旧播放并从当前主持 MP3 的开头重新开始', async () => {
    const audio = new FakeAudio()
    const player = new HostVoiceAudioPlayer(
      audio as unknown as HTMLAudioElement,
    )
    const first = player.play('/audio/host/seer-intro.mp3', 1)
    await Promise.resolve()
    audio.currentTime = 3

    const replay = player.play('/audio/host/seer-intro.mp3', 1)
    expect(audio.currentTime).toBe(0)
    await expect(first).resolves.toBe('stopped')

    audio.emit('ended')
    await expect(replay).resolves.toBe('ended')
    expect(audio.sourceSetCount).toBe(2)
  })

  it('停止后旧 ended 事件不会恢复旧播放', async () => {
    const audio = new FakeAudio()
    const player = new HostVoiceAudioPlayer(
      audio as unknown as HTMLAudioElement,
    )
    const playback = player.play('/audio/host/werewolf-intro.mp3', 1)

    player.stop()
    audio.emit('ended')
    await expect(playback).resolves.toBe('stopped')
    expect(audio.pauseCount).toBeGreaterThan(0)
  })
})
