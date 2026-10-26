import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, normalizeSettings } from './settings'

describe('V1.2.2 设置兼容', () => {
  it('新用户默认主持语速为 1.2', () => {
    expect(normalizeSettings(undefined).speechRate).toBe(1.2)
    expect(DEFAULT_SETTINGS.speechRate).toBe(1.2)
  })

  it('V1.1.1 旧设置会保留原值并补齐音频默认值', () => {
    expect(
      normalizeSettings({
        speechRate: 0.8,
        actionDuration: 15,
        autoNext: false,
        vibration: false,
      }),
    ).toEqual({
      ...DEFAULT_SETTINGS,
      speechRate: 0.8,
      actionDuration: 15,
      autoNext: false,
      vibration: false,
    })
  })

  it('保留旧版 0.8 语速，并接受 V1.2.2 的新增语速', () => {
    expect(normalizeSettings({ speechRate: 0.8 }).speechRate).toBe(0.8)
    expect(normalizeSettings({ speechRate: 0.9 }).speechRate).toBe(0.9)
    expect(normalizeSettings({ speechRate: 1.4 }).speechRate).toBe(1.4)
  })

  it('旧 localStorage 默认使用预生成语音与 100% 主持音量', () => {
    const settings = normalizeSettings({ speechRate: 1 })
    expect(settings.hostVoiceMode).toBe('prerecorded')
    expect(settings.hostVoiceVolume).toBe(100)
  })

  it('新用户使用柔和 BGM，旧用户保留暗夜选择', () => {
    expect(normalizeSettings(undefined).selectedBgm).toBe(
      'moonlit-conversation',
    )
    expect(normalizeSettings({ selectedBgm: 'dark-night' }).selectedBgm).toBe(
      'dark-night',
    )
  })

  it('主持模式和主持音量会校验并安全裁剪', () => {
    expect(
      normalizeSettings({ hostVoiceMode: 'tts', hostVoiceVolume: 67 }),
    ).toMatchObject({ hostVoiceMode: 'tts', hostVoiceVolume: 67 })
    expect(
      normalizeSettings({ hostVoiceMode: 'unknown', hostVoiceVolume: 150 }),
    ).toMatchObject({ hostVoiceMode: 'prerecorded', hostVoiceVolume: 100 })
  })

  it('异常音量和枚举值会安全回退或裁剪', () => {
    const settings = normalizeSettings({
      speechRate: 9,
      speechPitch: 3,
      bgmVolume: 130,
      roleSoundVolume: -20,
    })
    expect(settings.speechRate).toBe(DEFAULT_SETTINGS.speechRate)
    expect(settings.speechPitch).toBe(DEFAULT_SETTINGS.speechPitch)
    expect(settings.bgmVolume).toBe(100)
    expect(settings.roleSoundVolume).toBe(0)
  })
})
