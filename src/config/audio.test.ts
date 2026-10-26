import { describe, expect, it } from 'vitest'
import { BACKGROUND_MUSIC, getBackgroundMusic } from './audio'

describe('背景音乐配置', () => {
  it('柔和 BGM 为默认回退，旧暗夜 BGM 仍可选择', () => {
    expect(BACKGROUND_MUSIC.map((track) => track.id)).toEqual([
      'moonlit-conversation',
      'dark-night',
    ])
    expect(getBackgroundMusic('missing')?.id).toBe('moonlit-conversation')
    expect(getBackgroundMusic('dark-night')?.name).toBe('暗夜')
  })
})
