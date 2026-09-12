export type RoleId =
  | 'doppelganger'
  | 'werewolf'
  | 'minion'
  | 'mason'
  | 'seer'
  | 'robber'
  | 'troublemaker'
  | 'drunk'
  | 'insomniac'
  | 'hunter'
  | 'tanner'
  | 'villager'
  | 'sentinel'
  | 'alpha-wolf'
  | 'mystic-wolf'
  | 'apprentice-seer'
  | 'paranormal-investigator'
  | 'witch'
  | 'village-idiot'
  | 'revealer'
  | 'curator'
  | 'dream-wolf'
  | 'bodyguard'

export type RoleIconName =
  | 'copy'
  | 'moon'
  | 'eye'
  | 'users'
  | 'spark'
  | 'mask'
  | 'shuffle'
  | 'cup'
  | 'bed'
  | 'target'
  | 'leaf'
  | 'home'

export interface RoleDefinition {
  id: RoleId
  name: string
  icon: RoleIconName
  nightOrder: number | null
  wakesAtNight: boolean
  defaultDuration: number | null
  introText: string
  introTextWhenRoleSelected?: {
    roleId: RoleId
    text: string
  }
  outroText: string
  maxCount: number
  specialRule?: string | null
  specialBehavior?: 'FOLLOW_COPIED_ROLE_CALL' | null
  soundEffect?: string | null
  edition: 'base' | 'daybreak'
}

export type ConditionalStepId =
  | 'doppelganger-immediate-action'
  | 'doppelganger-minion-check'
  | 'doppelganger-insomniac-check'
  | 'doppelganger-revealer-check'
  | 'doppelganger-curator-check'

export type RoleSelection = Partial<Record<RoleId, number>>

export type HostAudioId =
  | 'night-intro'
  | 'dawn'
  | 'doppelganger-intro'
  | 'doppelganger-immediate'
  | 'doppelganger-close'
  | 'doppelganger-minion-check'
  | 'doppelganger-minion-wolves'
  | 'doppelganger-minion-close'
  | 'werewolf-intro'
  | 'werewolf-intro-doppelganger'
  | 'werewolf-lone'
  | 'werewolf-outro'
  | 'minion-intro'
  | 'minion-outro'
  | 'mason-intro'
  | 'mason-intro-doppelganger'
  | 'mason-outro'
  | 'seer-intro'
  | 'seer-outro'
  | 'robber-intro'
  | 'robber-outro'
  | 'troublemaker-intro'
  | 'troublemaker-outro'
  | 'drunk-intro'
  | 'drunk-outro'
  | 'insomniac-intro'
  | 'insomniac-outro'
  | 'doppelganger-insomniac-intro'
  | 'doppelganger-insomniac-outro'
  | 'sentinel-intro'
  | 'sentinel-outro'
  | 'alpha-wolf-intro'
  | 'alpha-wolf-outro'
  | 'mystic-wolf-intro'
  | 'mystic-wolf-outro'
  | 'apprentice-seer-intro'
  | 'apprentice-seer-outro'
  | 'paranormal-investigator-intro'
  | 'paranormal-investigator-outro'
  | 'witch-intro'
  | 'witch-outro'
  | 'village-idiot-intro'
  | 'village-idiot-outro'
  | 'revealer-intro'
  | 'revealer-outro'
  | 'curator-intro'
  | 'curator-outro'
  | 'shield-rule'
  | 'werewolf-dream-open'
  | 'dream-wolf-thumb'
  | 'werewolf-group-confirm'
  | 'werewolf-lone-dream'
  | 'extra-center-wolf-option'
  | 'werewolf-dream-outro'
  | 'doppelganger-immediate-daybreak'
  | 'doppelganger-revealer-intro'
  | 'doppelganger-curator-intro'

export interface NightStep {
  id: string
  kind:
    | 'darkness'
    | 'role'
    | 'group'
    | 'conditional'
    | 'dawn'
  name: string
  introText: string
  introSegments?: string[]
  outroText: string
  introHostAudio?: HostAudioId[]
  outroHostAudio?: HostAudioId[]
  duration: number
  roleId?: RoleId
  conditionalId?: ConditionalStepId
  selectedCount?: number
  soundEffect?: string | null
  specialRule?: string | null
  specialBehavior?: RoleDefinition['specialBehavior']
  modifiers?: Array<'SHIELD_RULES_ACTIVE' | 'EXTRA_CENTER_WOLF_ACTIVE'>
}

export interface HostSettings {
  // 0.8 仅用于兼容 V1.2.1 已保存的设置，不再作为新选择展示。
  speechRate: 0.8 | 0.9 | 1 | 1.1 | 1.2 | 1.3 | 1.4
  speechPitch: 0.8 | 0.9 | 1 | 1.1
  selectedVoice: string | null
  hostVoiceMode: 'prerecorded' | 'tts'
  hostVoiceVolume: number
  actionDuration: 5 | 8 | 10 | 15
  autoNext: boolean
  vibration: boolean
  bgmEnabled: boolean
  bgmVolume: number
  selectedBgm: string
  roleSoundEnabled: boolean
  roleSoundVolume: number
}

export type AppScreen =
  | 'home'
  | 'roles'
  | 'confirm'
  | 'hosting'
  | 'finished'
  | 'settings'
