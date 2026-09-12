import { describe, expect, it } from 'vitest'
import type { BackgroundMusicDefinition } from '../config/audio'
import { BackgroundMusicPlayer } from './backgroundMusic'

class FakeAudio {
  loop = false
  preload = ''
  src = ''
  volume = 1
  currentTime = 0
  playCount = 0
  pauseCount = 0
  loadCount = 0
  attributes = new Map<string, string>()
  listeners = new Map<string, Set<() => void>>()

  play() {
    this.playCount += 1
    return Promise.resolve()
  }

  pause() {
    this.pauseCount += 1
  }

  load() {
    this.loadCount += 1
  }

  setAttribute(name: string, value: string) {
    this.attributes.set(name, value)
  }

  addEventListener(type: string, listener: () => void) {
    const listeners = this.listeners.get(type) ?? new Set()
    listeners.add(listener)
    this.listeners.set(type, listeners)
  }

  emit(type: string) {
    this.listeners.get(type)?.forEach((listener) => listener())
  }
}

const track: BackgroundMusicDefinition = {
  id: 'dark-night',
  name: '暗夜',
  src: '/audio/bgm/dark-night.mp3',
}

describe('背景音乐播放器', () => {
  it('使用真实配置路径启动并开启循环', async () => {
    const audio = new FakeAudio()
    const player = new BackgroundMusicPlayer(
      audio as unknown as HTMLAudioElement,
    )

    await expect(player.start(track)).resolves.toBe(true)
    expect(audio.src).toBe('/audio/bgm/dark-night.mp3')
    expect(audio.loop).toBe(true)
    expect(audio.attributes.has('loop')).toBe(true)
    expect(audio.playCount).toBe(1)
  })

  it('音轨自然 ended 时使用同一实例从头续播且不重新淡入', async () => {
    const audio = new FakeAudio()
    const player = new BackgroundMusicPlayer(
      audio as unknown as HTMLAudioElement,
    )
    await player.start(track)
    player.fadeTo(0.3, 0)
    audio.currentTime = 142.92

    audio.emit('ended')
    await Promise.resolve()

    expect(audio.loop).toBe(true)
    expect(audio.currentTime).toBe(0)
    expect(audio.playCount).toBe(2)
    expect(audio.volume).toBe(0.3)
    expect(audio.listeners.get('ended')?.size).toBe(1)
  })

  it('主动停止后忽略迟到的 ended，不会重新播放', async () => {
    const audio = new FakeAudio()
    const player = new BackgroundMusicPlayer(
      audio as unknown as HTMLAudioElement,
    )
    await player.start(track)
    player.stop()
    const playCountAfterStop = audio.playCount

    audio.emit('ended')
    await Promise.resolve()

    expect(audio.playCount).toBe(playCountAfterStop)
  })

  it('调整阶段音量不会重新开始音轨', async () => {
    const audio = new FakeAudio()
    const player = new BackgroundMusicPlayer(
      audio as unknown as HTMLAudioElement,
    )
    await player.start(track)
    player.fadeTo(0.39, 0)
    player.fadeTo(0.114, 0)

    expect(audio.playCount).toBe(1)
    expect(audio.volume).toBeCloseTo(0.114)
  })

  it('停止后暂停并回到起点', async () => {
    const audio = new FakeAudio()
    const player = new BackgroundMusicPlayer(
      audio as unknown as HTMLAudioElement,
    )
    await player.start(track)
    audio.currentTime = 20
    player.stop()

    expect(audio.pauseCount).toBeGreaterThan(0)
    expect(audio.currentTime).toBe(0)
    expect(audio.volume).toBe(0)
  })
})
