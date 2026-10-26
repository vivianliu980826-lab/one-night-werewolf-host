import { publicAssetPath } from '../utils/publicAssetPath'

export interface BackgroundMusicDefinition {
  id: string
  name: string
  src: string
}

// 角色登场音效素材尚未制作。保留 soundEffect 配置和播放架构，当前统一跳过。
export const ROLE_SOUND_ASSETS_READY = false

// 音频文件由 public 提供；配置与页面解耦，后续可直接追加曲目。
export const BACKGROUND_MUSIC: BackgroundMusicDefinition[] = [
  {
    id: 'moonlit-conversation',
    name: '月光漫谈',
    src: publicAssetPath('audio/bgm/moonlit-conversation.wav'),
  },
  {
    id: 'dark-night',
    name: '暗夜',
    src: publicAssetPath('audio/bgm/dark-night.mp3'),
  },
]

export function getBackgroundMusic(id: string) {
  return (
    BACKGROUND_MUSIC.find((track) => track.id === id) ??
    BACKGROUND_MUSIC[0] ??
    null
  )
}
