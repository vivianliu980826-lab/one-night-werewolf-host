import { describe, expect, it } from 'vitest'
import { RoleSoundPlayer } from './roleSound'

class FakeAudio {
  preload = ''
  volume = 1
  currentTime = 0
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
      ? Promise.reject(new Error('missing audio'))
      : Promise.resolve()
  }

  pause() {
    this.pauseCount += 1
  }

  load() {
    this.loadCount += 1
  }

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

describe('角色音效播放器', () => {
  it('音效文件失败时流程正常完成', async () => {
    const audio = new FakeAudio()
    audio.rejectPlay = true
    const player = new RoleSoundPlayer(audio as unknown as HTMLAudioElement)
    await expect(player.play('/missing.mp3', 0.7)).resolves.toBe('error')
  })

  it('暂停和继续复用当前音频，不重新设置来源', async () => {
    const audio = new FakeAudio()
    const player = new RoleSoundPlayer(audio as unknown as HTMLAudioElement)
    const result = player.play('/werewolf.mp3', 0.7)
    player.pause()
    player.resume()
    audio.emit('ended')

    await expect(result).resolves.toBe('ended')
    expect(audio.sourceSetCount).toBe(1)
    expect(audio.playCount).toBe(2)
  })

  it('停止当前音效会使旧回调安全结束', async () => {
    const audio = new FakeAudio()
    const player = new RoleSoundPlayer(audio as unknown as HTMLAudioElement)
    const result = player.play('/werewolf.mp3', 0.7)
    player.stop()
    await expect(result).resolves.toBe('skipped')
    expect(audio.pauseCount).toBeGreaterThan(0)
  })
})
