import { describe, expect, it } from 'vitest'
import { HOST_AUDIO } from './hostAudio'
import { generateNightFlow } from '../utils/generateNightFlow'
import type { HostAudioId, RoleId } from '../types/game'

const BASE_HOST_AUDIO_IDS: HostAudioId[] = [
  'night-intro',
  'dawn',
  'doppelganger-intro',
  'doppelganger-immediate',
  'doppelganger-close',
  'doppelganger-minion-check',
  'doppelganger-minion-wolves',
  'doppelganger-minion-close',
  'werewolf-intro',
  'werewolf-intro-doppelganger',
  'werewolf-lone',
  'werewolf-outro',
  'minion-intro',
  'minion-outro',
  'mason-intro',
  'mason-intro-doppelganger',
  'mason-outro',
  'seer-intro',
  'seer-outro',
  'robber-intro',
  'robber-outro',
  'troublemaker-intro',
  'troublemaker-outro',
  'drunk-intro',
  'drunk-outro',
  'insomniac-intro',
  'insomniac-outro',
  'doppelganger-insomniac-intro',
  'doppelganger-insomniac-outro',
]

const DAYBREAK_HOST_AUDIO_IDS: HostAudioId[] = [
  'sentinel-intro',
  'sentinel-outro',
  'alpha-wolf-intro',
  'alpha-wolf-outro',
  'mystic-wolf-intro',
  'mystic-wolf-outro',
  'apprentice-seer-intro',
  'apprentice-seer-outro',
  'paranormal-investigator-intro',
  'paranormal-investigator-outro',
  'witch-intro',
  'witch-outro',
  'village-idiot-intro',
  'village-idiot-outro',
  'revealer-intro',
  'revealer-outro',
  'curator-intro',
  'curator-outro',
  'shield-rule',
  'werewolf-dream-open',
  'dream-wolf-thumb',
  'werewolf-group-confirm',
  'werewolf-lone-dream',
  'extra-center-wolf-option',
  'werewolf-dream-outro',
  'doppelganger-immediate-daybreak',
  'doppelganger-revealer-intro',
  'doppelganger-curator-intro',
]

describe('正式主持音频配置', () => {
  it('保留 29 个基础版 ID，并加入 28 个破晓 ID、唯一 MP3 路径和 fallback 文本', () => {
    const definitions = Object.values(HOST_AUDIO)
    expect(BASE_HOST_AUDIO_IDS).toHaveLength(29)
    expect(DAYBREAK_HOST_AUDIO_IDS).toHaveLength(28)
    expect(definitions).toHaveLength(57)
    expect(new Set(definitions.map((item) => item.id)).size).toBe(57)
    expect(new Set(definitions.map((item) => item.src)).size).toBe(57)
    expect(Object.keys(HOST_AUDIO)).toEqual([
      ...BASE_HOST_AUDIO_IDS,
      ...DAYBREAK_HOST_AUDIO_IDS,
    ])
    expect(
      definitions.every(
        (item) =>
          item.src === `/audio/host/${item.id}.mp3` &&
          item.fallbackText.length > 0,
      ),
    ).toBe(true)
  })

  it('天黑和天亮使用对应的正式主持音频', () => {
    const flow = generateNightFlow({ werewolf: 2 }, 10)
    expect(flow[0].introHostAudio).toEqual(['night-intro'])
    expect(flow.at(-1)?.introHostAudio).toEqual(['dawn'])
  })

  it('狼人包含孤狼提示，并根据魔形女选择正确开场版本', () => {
    const normal = generateNightFlow({ werewolf: 2 }, 10).find(
      (step) => step.roleId === 'werewolf',
    )
    const withDoppelganger = generateNightFlow(
      { doppelganger: 1, werewolf: 2 },
      10,
    ).find((step) => step.roleId === 'werewolf')

    expect(normal?.introHostAudio).toEqual([
      'werewolf-intro',
      'werewolf-lone',
    ])
    expect(withDoppelganger?.introHostAudio).toEqual([
      'werewolf-intro-doppelganger',
      'werewolf-lone',
    ])
  })

  it('守夜人根据魔形女选择正确开场版本', () => {
    const normal = generateNightFlow({ mason: 2 }, 10).find(
      (step) => step.roleId === 'mason',
    )
    const withDoppelganger = generateNightFlow(
      { doppelganger: 1, mason: 2 },
      10,
    ).find((step) => step.roleId === 'mason')

    expect(normal?.introHostAudio).toEqual(['mason-intro'])
    expect(withDoppelganger?.introHostAudio).toEqual([
      'mason-intro-doppelganger',
    ])
  })

  it('魔形女爪牙和失眠者条件步骤保持既有顺序与逐段音频', () => {
    const flow = generateNightFlow(
      { doppelganger: 1, minion: 1, insomniac: 1 },
      10,
    )
    const immediate = flow.find(
      (step) => step.conditionalId === 'doppelganger-immediate-action',
    )
    const minion = flow.find(
      (step) => step.conditionalId === 'doppelganger-minion-check',
    )
    const insomniac = flow.find(
      (step) => step.conditionalId === 'doppelganger-insomniac-check',
    )

    expect(immediate).toMatchObject({
      introHostAudio: ['doppelganger-immediate'],
      outroHostAudio: [],
    })
    expect(minion).toMatchObject({
      introHostAudio: [
        'doppelganger-minion-check',
        'doppelganger-minion-wolves',
      ],
      outroHostAudio: ['doppelganger-minion-close'],
    })
    expect(insomniac).toMatchObject({
      introHostAudio: ['doppelganger-insomniac-intro'],
      outroHostAudio: ['doppelganger-insomniac-outro'],
    })
  })

  it.each([
    ['alpha-wolf', 'alpha-wolf'],
    ['mystic-wolf', 'mystic-wolf'],
    ['apprentice-seer', 'apprentice-seer'],
    ['paranormal-investigator', 'paranormal-investigator'],
    ['witch', 'witch'],
    ['village-idiot', 'village-idiot'],
    ['revealer', 'revealer'],
    ['curator', 'curator'],
  ] as const)('%s 使用破晓正式 intro/outro MP3', (roleId, audioPrefix) => {
    const step = generateNightFlow({ [roleId]: 1 }, 10).find(
      (item) => item.roleId === roleId,
    )
    expect(step?.introHostAudio).toEqual([`${audioPrefix}-intro`])
    expect(step?.outroHostAudio).toEqual([`${audioPrefix}-outro`])
  })

  it('哨兵开场播报护盾规则，且使用原有录音', () => {
    const sentinel = generateNightFlow({ sentinel: 1 }, 10).find(
      (step) => step.id === 'sentinel',
    )
    expect(sentinel?.introHostAudio).toEqual(['sentinel-intro', 'shield-rule'])
    expect(sentinel?.outroHostAudio).toEqual(['sentinel-outro'])
    expect(sentinel?.introText).toBe(
      HOST_AUDIO['sentinel-intro'].fallbackText + HOST_AUDIO['shield-rule'].fallbackText,
    )
  })

  it('Seer + Sentinel + Alpha 保留额外中央牌提示但不重复护盾规则', () => {
    const seer = generateNightFlow(
      { seer: 1, sentinel: 1, 'alpha-wolf': 1 },
      10,
    ).find((step) => step.roleId === 'seer')

    expect(seer?.introHostAudio).toEqual([
      'seer-intro',
      'extra-center-wolf-option',
    ])
    expect(seer?.outroHostAudio).toEqual(['seer-outro'])
  })

  it.each([
    ['apprentice-seer', 'apprentice-seer-intro'],
    ['witch', 'witch-intro'],
    ['drunk', 'drunk-intro'],
  ] as const)('%s 在 Alpha 局追加中央狼人牌提示', (roleId, intro) => {
    const step = generateNightFlow(
      { 'alpha-wolf': 1, [roleId]: 1 } as Partial<Record<RoleId, number>>,
      10,
    ).find((item) => item.roleId === roleId)
    expect(step?.introHostAudio).toEqual([
      intro,
      'extra-center-wolf-option',
    ])
  })

  it('Doppelgänger + Sentinel 仍使用正常开场', () => {
    const doppelganger = generateNightFlow(
      { doppelganger: 1, sentinel: 1 },
      10,
    ).find((step) => step.id === 'doppelganger')
    expect(doppelganger?.introHostAudio).toEqual(['doppelganger-intro'])
  })

  it('Daybreak 魔形女立即行动只使用一个正式提示', () => {
    const immediate = generateNightFlow(
      { doppelganger: 1, sentinel: 1, revealer: 1 },
      10,
    ).find((step) => step.id === 'doppelganger-immediate-action')
    expect(immediate?.introHostAudio).toEqual([
      'doppelganger-immediate-daybreak',
    ])
  })

  it('贪睡狼使用四段 intro 与专用 outro', () => {
    const group = generateNightFlow({ 'dream-wolf': 1 }, 10).find(
      (step) => step.id === 'werewolf-group',
    )
    expect(group?.introHostAudio).toEqual([
      'werewolf-dream-open',
      'dream-wolf-thumb',
      'werewolf-group-confirm',
      'werewolf-lone-dream',
    ])
    expect(group?.outroHostAudio).toEqual(['werewolf-dream-outro'])
  })

  it('贪睡狼 + Alpha 在四段后追加额外中央牌提示', () => {
    const group = generateNightFlow(
      { 'dream-wolf': 1, 'alpha-wolf': 1 },
      10,
    ).find((step) => step.id === 'werewolf-group')
    expect(group?.introHostAudio).toEqual([
      'werewolf-dream-open',
      'dream-wolf-thumb',
      'werewolf-group-confirm',
      'werewolf-lone-dream',
      'extra-center-wolf-option',
    ])
  })

  it.each([
    ['doppelganger-revealer-check', 'doppelganger-revealer-intro'],
    ['doppelganger-curator-check', 'doppelganger-curator-intro'],
  ] as const)('%s 使用正式 intro 并复用魔形女闭眼', (id, intro) => {
    const roleId = id.includes('revealer') ? 'revealer' : 'curator'
    const step = generateNightFlow(
      { doppelganger: 1, [roleId]: 1 },
      10,
    ).find((item) => item.id === id)
    expect(step?.introHostAudio).toEqual([intro])
    expect(step?.outroHostAudio).toEqual(['doppelganger-close'])
  })
})
