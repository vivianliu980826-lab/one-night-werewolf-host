import type { HostSettings } from '../types/game'

export const DEFAULT_SETTINGS: HostSettings = {
  speechRate: 1.2,
  speechPitch: 1,
  selectedVoice: null,
  hostVoiceMode: 'prerecorded',
  hostVoiceVolume: 100,
  actionDuration: 10,
  autoNext: true,
  vibration: true,
  bgmEnabled: true,
  bgmVolume: 30,
  selectedBgm: 'moonlit-conversation',
  roleSoundEnabled: true,
  roleSoundVolume: 70,
}

export const STORAGE_KEYS = {
  settings: 'one-night-host.settings.v1',
  roles: 'one-night-host.roles.v1',
  playerCount: 'one-night-host.player-count.v1',
} as const

// 0.8 保留用于读取旧版设置；V1.2.2 的设置页不再提供该选项。
const SPEECH_RATES = [0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4] as const
const SPEECH_PITCHES = [0.8, 0.9, 1, 1.1] as const
const ACTION_DURATIONS = [5, 8, 10, 15] as const

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object'
}

function hasValue<T>(values: readonly T[], value: unknown): value is T {
  return values.some((candidate) => candidate === value)
}

function clampPercentage(value: unknown, fallback: number) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.min(100, Math.max(0, Math.round(value)))
}

// 旧版设置对象没有正式主持语音字段；读取时合并默认值并校验，避免白屏。
export function normalizeSettings(value: unknown): HostSettings {
  const stored = isRecord(value) ? value : {}

  return {
    speechRate: hasValue(SPEECH_RATES, stored.speechRate)
      ? stored.speechRate
      : DEFAULT_SETTINGS.speechRate,
    speechPitch: hasValue(SPEECH_PITCHES, stored.speechPitch)
      ? stored.speechPitch
      : DEFAULT_SETTINGS.speechPitch,
    selectedVoice:
      typeof stored.selectedVoice === 'string' && stored.selectedVoice
        ? stored.selectedVoice
        : null,
    hostVoiceMode:
      stored.hostVoiceMode === 'prerecorded' || stored.hostVoiceMode === 'tts'
        ? stored.hostVoiceMode
        : DEFAULT_SETTINGS.hostVoiceMode,
    hostVoiceVolume: clampPercentage(
      stored.hostVoiceVolume,
      DEFAULT_SETTINGS.hostVoiceVolume,
    ),
    actionDuration: hasValue(ACTION_DURATIONS, stored.actionDuration)
      ? stored.actionDuration
      : DEFAULT_SETTINGS.actionDuration,
    autoNext:
      typeof stored.autoNext === 'boolean'
        ? stored.autoNext
        : DEFAULT_SETTINGS.autoNext,
    vibration:
      typeof stored.vibration === 'boolean'
        ? stored.vibration
        : DEFAULT_SETTINGS.vibration,
    bgmEnabled:
      typeof stored.bgmEnabled === 'boolean'
        ? stored.bgmEnabled
        : DEFAULT_SETTINGS.bgmEnabled,
    bgmVolume: clampPercentage(
      stored.bgmVolume,
      DEFAULT_SETTINGS.bgmVolume,
    ),
    selectedBgm:
      typeof stored.selectedBgm === 'string' && stored.selectedBgm
        ? stored.selectedBgm
        : DEFAULT_SETTINGS.selectedBgm,
    roleSoundEnabled:
      typeof stored.roleSoundEnabled === 'boolean'
        ? stored.roleSoundEnabled
        : DEFAULT_SETTINGS.roleSoundEnabled,
    roleSoundVolume: clampPercentage(
      stored.roleSoundVolume,
      DEFAULT_SETTINGS.roleSoundVolume,
    ),
  }
}
