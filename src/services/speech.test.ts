import { describe, expect, it } from 'vitest'
import { canResolveSpeechSafetyCheck, chooseSpeechVoice } from './speech'

describe('TTS 安全检查', () => {
  it('语音仍在播放时不能由保险检查提前完成', () => {
    expect(
      canResolveSpeechSafetyCheck({ speaking: true, pending: false }),
    ).toBe(false)
  })

  it('语音队列仍有等待内容时不能由保险检查提前完成', () => {
    expect(
      canResolveSpeechSafetyCheck({ speaking: false, pending: true }),
    ).toBe(false)
  })

  it('只有语音队列完全空闲时才允许处理缺失的 onend', () => {
    expect(
      canResolveSpeechSafetyCheck({ speaking: false, pending: false }),
    ).toBe(true)
  })
})

describe('TTS 声线回退', () => {
  function voice(name: string, lang: string, voiceURI = name) {
    return {
      name,
      lang,
      voiceURI,
      default: false,
      localService: true,
    } as SpeechSynthesisVoice
  }

  it('已保存声线不存在时安全回退到 zh-CN', () => {
    const voices = [voice('English', 'en-US'), voice('普通话', 'zh-CN')]
    expect(chooseSpeechVoice(voices, 'missing')?.name).toBe('普通话')
  })

  it('存在已保存声线时优先使用用户选择', () => {
    const voices = [voice('普通话', 'zh-CN'), voice('粤语', 'zh-HK')]
    expect(chooseSpeechVoice(voices, '粤语')?.name).toBe('粤语')
  })
})
