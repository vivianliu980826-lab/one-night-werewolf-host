import { describe, expect, it } from 'vitest'
import { ROLES } from '../config/roles'
import type { RoleId, RoleSelection } from '../types/game'
import {
  getDoppelgangerGuidance,
  getSettlementReminders,
  getSetupReminders,
} from './gameGuidance'
import {
  countSelectedCards,
  getCenterCardContext,
  sanitizeRoleSelection,
  validateGameSetup,
} from './gameSetup'
import { generateNightFlow } from './generateNightFlow'

const BASE_ROLE_IDS: RoleId[] = [
  'doppelganger',
  'werewolf',
  'minion',
  'mason',
  'seer',
  'robber',
  'troublemaker',
  'drunk',
  'insomniac',
  'villager',
  'hunter',
  'tanner',
]

const DAYBREAK_ROLE_IDS: RoleId[] = [
  'sentinel',
  'alpha-wolf',
  'mystic-wolf',
  'apprentice-seer',
  'paranormal-investigator',
  'witch',
  'village-idiot',
  'revealer',
  'curator',
  'dream-wolf',
  'bodyguard',
]

const allSelected = Object.fromEntries(
  ROLES.map((role) => [role.id, 1]),
) as RoleSelection

function findStep(selection: RoleSelection, id: string) {
  return generateNightFlow(selection, 10).find((step) => step.id === id)
}

describe('V2.0 角色库', () => {
  it('包含 23 种、27 张普通身份牌', () => {
    expect(ROLES).toHaveLength(23)
    expect(ROLES.reduce((sum, role) => sum + role.maxCount, 0)).toBe(27)
  })

  it('基础版为 12 种 16 张，破晓为 11 种 11 张', () => {
    const base = ROLES.filter((role) => role.edition !== 'daybreak')
    const daybreak = ROLES.filter((role) => role.edition === 'daybreak')

    expect(base.map((role) => role.id)).toEqual(BASE_ROLE_IDS)
    expect(base.reduce((sum, role) => sum + role.maxCount, 0)).toBe(16)
    expect(daybreak.map((role) => role.id)).toEqual(DAYBREAK_ROLE_IDS)
    expect(daybreak.map((role) => role.name)).toEqual([
      '哨兵',
      '阿尔法狼',
      '狼先知',
      '见习预言家',
      '灵异侦探',
      '女巫',
      '村庄白痴',
      '揭密者',
      '监护人',
      '贪睡狼',
      '保镖',
    ])
    expect(daybreak.reduce((sum, role) => sum + role.maxCount, 0)).toBe(11)
  })

  it('所有身份牌数量上限正确', () => {
    const maxCounts = Object.fromEntries(
      ROLES.map((role) => [role.id, role.maxCount]),
    )
    expect(maxCounts).toEqual({
      doppelganger: 1,
      werewolf: 2,
      minion: 1,
      mason: 2,
      seer: 1,
      robber: 1,
      troublemaker: 1,
      drunk: 1,
      insomniac: 1,
      villager: 3,
      hunter: 1,
      tanner: 1,
      sentinel: 1,
      'alpha-wolf': 1,
      'mystic-wolf': 1,
      'apprentice-seer': 1,
      'paranormal-investigator': 1,
      witch: 1,
      'village-idiot': 1,
      revealer: 1,
      curator: 1,
      'dream-wolf': 1,
      bodyguard: 1,
    })
  })

  it('旧 localStorage 选角会保留基础角色并补齐扩展角色', () => {
    const migrated = sanitizeRoleSelection({ werewolf: 3, mason: 2, seer: 1 })
    expect(migrated.werewolf).toBe(2)
    expect(migrated.mason).toBe(2)
    expect(migrated.seer).toBe(1)
    for (const id of DAYBREAK_ROLE_IDS) expect(migrated[id]).toBe(0)
  })
})

describe('基础版 golden flow', () => {
  it('未选破晓角色时保持 V1.2 的步骤、顺序和正式音频映射', () => {
    const baseSelection: RoleSelection = {
      doppelganger: 1,
      werewolf: 2,
      minion: 1,
      mason: 2,
      seer: 1,
      robber: 1,
      troublemaker: 1,
      drunk: 1,
      insomniac: 1,
      villager: 3,
      hunter: 1,
      tanner: 1,
    }
    const flow = generateNightFlow(baseSelection, 10)

    expect(flow.map((step) => step.id)).toEqual([
      'darkness',
      'doppelganger',
      'doppelganger-immediate-action',
      'doppelganger-minion-check',
      'werewolf-group',
      'minion',
      'mason',
      'seer',
      'robber',
      'troublemaker',
      'drunk',
      'insomniac',
      'doppelganger-insomniac-check',
      'dawn',
    ])
    expect(flow.map((step) => [step.introHostAudio, step.outroHostAudio])).toEqual([
      [['night-intro'], []],
      [['doppelganger-intro'], []],
      [['doppelganger-immediate'], []],
      [
        ['doppelganger-minion-check', 'doppelganger-minion-wolves'],
        ['doppelganger-minion-close'],
      ],
      [
        ['werewolf-intro-doppelganger', 'werewolf-lone'],
        ['werewolf-outro'],
      ],
      [['minion-intro'], ['minion-outro']],
      [['mason-intro-doppelganger'], ['mason-outro']],
      [['seer-intro'], ['seer-outro']],
      [['robber-intro'], ['robber-outro']],
      [['troublemaker-intro'], ['troublemaker-outro']],
      [['drunk-intro'], ['drunk-outro']],
      [['insomniac-intro'], ['insomniac-outro']],
      [
        ['doppelganger-insomniac-intro'],
        ['doppelganger-insomniac-outro'],
      ],
      [['dawn'], []],
    ])
  })
})

describe('V2.0 NightStep 顺序', () => {
  it('按照完整 wake order 生成 group实际步骤', () => {
    const ids = generateNightFlow(allSelected, 10).map((step) => step.id)
    expect(ids).toEqual([
      'darkness',
      'sentinel',
      'doppelganger',
      'doppelganger-immediate-action',
      'doppelganger-minion-check',
      'werewolf-group',
      'alpha-wolf',
      'mystic-wolf',
      'minion',
      'mason',
      'seer',
      'apprentice-seer',
      'paranormal-investigator',
      'robber',
      'witch',
      'troublemaker',
      'village-idiot',
      'drunk',
      'insomniac',
      'doppelganger-insomniac-check',
      'revealer',
      'doppelganger-revealer-check',
      'curator',
      'doppelganger-curator-check',
      'dawn',
    ])
  })

  it('村民、猎人、皮匠、贪睡狼、保镖没有独立角色步骤', () => {
    const noWakeIds: RoleId[] = [
      'villager',
      'hunter',
      'tanner',
      'dream-wolf',
      'bodyguard',
    ]
    const flow = generateNightFlow(
      { villager: 3, hunter: 1, tanner: 1, 'dream-wolf': 1, bodyguard: 1 },
      10,
    )
    for (const id of noWakeIds) {
      expect(flow.some((step) => step.kind === 'role' && step.roleId === id)).toBe(false)
    }
    expect(flow.some((step) => step.id === 'werewolf-group')).toBe(true)
  })
})

describe('V2.0.1 哨兵与魔形女顺序', () => {
  it('Sentinel index 小于 Doppelganger index', () => {
    const flow = generateNightFlow({ sentinel: 1, doppelganger: 1 }, 10)
    const sentinelIndex = flow.findIndex((step) => step.id === 'sentinel')
    const doppelgangerIndex = flow.findIndex(
      (step) => step.id === 'doppelganger',
    )

    expect(sentinelIndex).toBeGreaterThan(0)
    expect(sentinelIndex).toBeLessThan(doppelgangerIndex)
  })

  it('有哨兵时魔形女保持简洁台词，同时保留护盾规则状态', () => {
    const doppelganger = findStep(
      { sentinel: 1, doppelganger: 1 },
      'doppelganger',
    )
    expect(doppelganger?.introText).toBe(
      '魔形女请睁眼，查看一名其他玩家的身份牌。你现在成为该身份。',
    )
    expect(doppelganger?.introHostAudio).toEqual(['doppelganger-intro'])
    expect(doppelganger?.modifiers).toContain('SHIELD_RULES_ACTIVE')
  })

  it('无哨兵时基础版魔形女台词和正式 MP3保持不变', () => {
    const doppelganger = findStep({ doppelganger: 1 }, 'doppelganger')
    expect(doppelganger?.introText).toBe(
      '魔形女请睁眼，查看一名其他玩家的身份牌。你现在成为该身份。',
    )
    expect(doppelganger?.introHostAudio).toEqual(['doppelganger-intro'])
  })

  it('哨兵存在时魔形女立即行动无需重复护盾说明', () => {
    const immediate = findStep(
      { sentinel: 1, doppelganger: 1, robber: 1, drunk: 1 },
      'doppelganger-immediate-action',
    )
    expect(immediate?.introText).not.toContain('护盾')
    expect(immediate?.introHostAudio).toEqual([
      'doppelganger-immediate-daybreak',
    ])
  })
})

describe('V2.0.1 可选与强制能力台词', () => {
  it.each([
    ['sentinel', '你可以给'],
    ['mystic-wolf', '你可以查看'],
    ['apprentice-seer', '你可以查看'],
    ['paranormal-investigator', '你最多可以依次查看'],
    ['witch', '你可以查看'],
    ['village-idiot', '你可以将'],
    ['revealer', '你可以翻开'],
    ['curator', '你可以随机选择'],
  ] as const)('%s 使用可选能力措辞', (roleId, wording) => {
    expect(findStep({ [roleId]: 1 }, roleId)?.introText).toContain(wording)
  })

  it('阿尔法狼和酒鬼仍使用必须执行的措辞', () => {
    const alpha = findStep({ 'alpha-wolf': 1 }, 'alpha-wolf')
    const drunk = findStep({ drunk: 1 }, 'drunk')

    expect(alpha?.introText).toContain('将中央狼人牌与')
    expect(alpha?.introText).not.toContain('可以')
    expect(drunk?.introText).toContain('与一张中央牌交换')
    expect(drunk?.introText).not.toContain('可以')
  })
})

describe('狼人共同阶段和贪睡狼', () => {
  it('所有狼人只生成一个 group step，贪睡狼使用闭眼拇指提示', () => {
    const flow = generateNightFlow(
      { werewolf: 2, 'alpha-wolf': 1, 'mystic-wolf': 1, 'dream-wolf': 1 },
      10,
    )
    const groups = flow.filter((step) => step.kind === 'group')
    expect(groups).toHaveLength(1)
    expect(groups[0]).toMatchObject({ id: 'werewolf-group', selectedCount: 5 })
    expect(groups[0].introText).toBe('狼人确认彼此。孤狼可以查看一张中央牌。')
    expect(groups[0].introSegments).toEqual([
      '除贪睡狼外的狼人请睁眼。',
      '贪睡狼请保持闭眼并伸出拇指。',
      '狼人确认彼此。',
      '如果你没有看到其他狼人，也没有看到贪睡狼的拇指，可以查看一张中央牌。',
      '额外中央牌也可以选择。',
    ])
    expect(groups[0].outroText).toContain('贪睡狼请收回拇指')
  })

  it('爪牙阶段要求所有狼人闭眼伸出拇指', () => {
    const minion = findStep({ minion: 1, 'dream-wolf': 1 }, 'minion')
    expect(minion?.introText).toContain('所有狼人请保持闭眼并伸出拇指')
    expect(minion?.introText).not.toContain('魔形女')
  })
})

describe('阿尔法狼 setup 与中央狼人牌', () => {
  it('额外中央狼人牌不计入普通牌总数', () => {
    const selection: RoleSelection = {
      'alpha-wolf': 1,
      werewolf: 1,
      seer: 1,
      robber: 1,
      troublemaker: 1,
      drunk: 1,
      villager: 3,
    }
    expect(countSelectedCards(selection)).toBe(9)
    expect(validateGameSetup(selection, 6)).toMatchObject({
      selectedCards: 9,
      requiredCards: 9,
      isValid: true,
    })
    expect(getCenterCardContext(selection)).toEqual({
      normalCenterCards: 3,
      hasExtraCenterWolf: true,
      totalCenterCards: 4,
    })
  })

  it('四张其他狼人牌全在普通牌池时禁止开始', () => {
    const selection: RoleSelection = {
      'alpha-wolf': 1,
      werewolf: 2,
      'mystic-wolf': 1,
      'dream-wolf': 1,
      seer: 1,
    }
    expect(validateGameSetup(selection, 3)).toMatchObject({
      selectedCards: 6,
      requiredCards: 6,
      alphaWolfExtraCardAvailable: false,
      isValid: false,
      setupError: '阿尔法狼需要额外准备一张未参与普通牌池的狼人身份牌。',
    })
  })

  it('生成准备提醒和独立行动 step', () => {
    const selection: RoleSelection = { 'alpha-wolf': 1 }
    expect(getSetupReminders(selection)).toContain(
      '额外中央狼人牌已横放在三张中央牌旁边',
    )
    expect(findStep(selection, 'alpha-wolf')).toMatchObject({
      kind: 'role',
      duration: 6,
    })
  })
})

describe('哨兵护盾 modifier', () => {
  const shieldedSelection: RoleSelection = {
    sentinel: 1,
    seer: 1,
    'mystic-wolf': 1,
    'paranormal-investigator': 1,
    robber: 1,
    witch: 1,
    troublemaker: 1,
    'village-idiot': 1,
    drunk: 1,
    insomniac: 1,
    revealer: 1,
    curator: 1,
  }

  it('哨兵生成步骤并激活 SHIELD_RULES_ACTIVE', () => {
    const flow = generateNightFlow(shieldedSelection, 10)
    expect(flow.find((step) => step.id === 'sentinel')).toBeDefined()
    expect(
      flow.filter((step) => step.kind !== 'darkness' && step.kind !== 'dawn')
        .every((step) => step.modifiers?.includes('SHIELD_RULES_ACTIVE')),
    ).toBe(true)
  })

  it('所有角色组合中只有哨兵回合播报一次护盾规则（录音与 TTS）', () => {
    const flow = generateNightFlow(allSelected, 10)
    expect(flow[1].id).toBe('sentinel')
    expect(flow.filter((step) => step.introText.includes('护盾')).map((step) => step.id))
      .toEqual(['sentinel'])
    expect(flow.flatMap((step) => step.introHostAudio ?? []).filter((id) => id === 'shield-rule'))
      .toEqual(['shield-rule'])
    expect(flow.filter((step) => step.introHostAudio?.includes('shield-rule')).map((step) => step.id))
      .toEqual(['sentinel'])
    expect(flow.every((step) => !step.outroText.includes('护盾'))).toBe(true)
  })

  it('没有哨兵时完全不播报护盾规则', () => {
    const selection = { ...allSelected, sentinel: 0 }
    const flow = generateNightFlow(selection, 10)
    expect(flow.some((step) => step.id === 'sentinel')).toBe(false)
    expect(flow.every((step) => !step.introText.includes('护盾'))).toBe(true)
    expect(flow.every((step) => !step.introHostAudio?.includes('shield-rule'))).toBe(true)
    expect(flow.every((step) => !step.modifiers?.includes('SHIELD_RULES_ACTIVE'))).toBe(true)
  })
})

describe('额外中央狼人牌 modifier', () => {
  it.each(['seer', 'apprentice-seer', 'witch', 'drunk'] as RoleId[])(
    '%s 主持词允许选择额外中央狼人牌',
    (roleId) => {
      const step = findStep({ 'alpha-wolf': 1, [roleId]: 1 }, roleId)
      expect(step?.introText).toContain('额外中央狼人牌也可以选择')
      expect(step?.modifiers).toContain('EXTRA_CENTER_WOLF_ACTIVE')
    },
  )
})

describe('魔形女与破晓角色', () => {
  it('立即行动提示覆盖本局可立即行动的扩展角色', () => {
    const immediateIds: RoleId[] = [
      'sentinel',
      'alpha-wolf',
      'mystic-wolf',
      'apprentice-seer',
      'paranormal-investigator',
      'witch',
      'village-idiot',
    ]
    const selection = Object.fromEntries([
      ['doppelganger', 1],
      ...immediateIds.map((id) => [id, 1]),
    ]) as RoleSelection
    const immediate = findStep(selection, 'doppelganger-immediate-action')
    const guidance = getDoppelgangerGuidance(selection)

    expect(immediate?.introText).toBe(
      '如果你现在成为了需要立即行动的角色，请立即执行该角色的行动。',
    )
    expect(immediate?.introHostAudio).toEqual([
      'doppelganger-immediate-daybreak',
      'extra-center-wolf-option',
    ])
    expect(guidance.find((group) => group.label === '立即行动')?.roles).toEqual([
      '哨兵',
      '阿尔法狼',
      '狼先知',
      '见习预言家',
      '灵异侦探',
      '女巫',
      '村庄白痴',
    ])
  })

  it('魔形女阿尔法狼/狼先知参与狼人共同阶段但不在正式阶段再次被点名', () => {
    const selection: RoleSelection = {
      doppelganger: 1,
      'alpha-wolf': 1,
      'mystic-wolf': 1,
    }
    const flow = generateNightFlow(selection, 10)
    expect(flow.find((step) => step.id === 'werewolf-group')?.introSegments?.join('')).toContain(
      '成为狼人身份的魔形女',
    )
    expect(flow.find((step) => step.id === 'alpha-wolf')?.introText).not.toContain(
      '魔形女',
    )
    expect(flow.find((step) => step.id === 'mystic-wolf')?.introText).not.toContain(
      '魔形女',
    )
  })

  it('魔形女贪睡狼在狼人共同阶段闭眼伸拇指', () => {
    const group = findStep(
      { doppelganger: 1, 'dream-wolf': 1 },
      'werewolf-group',
    )
    expect(group?.introSegments?.join('')).toContain('成为贪睡狼的魔形女')
    expect(group?.introSegments?.join('')).toContain('保持闭眼并伸出拇指')
  })

  it('揭密者、监护人和失眠者条件步骤位于对应正常阶段之后', () => {
    const flow = generateNightFlow(
      { doppelganger: 1, insomniac: 1, revealer: 1, curator: 1 },
      10,
    )
    for (const [role, conditional] of [
      ['insomniac', 'doppelganger-insomniac-check'],
      ['revealer', 'doppelganger-revealer-check'],
      ['curator', 'doppelganger-curator-check'],
    ]) {
      expect(flow.findIndex((step) => step.id === conditional)).toBe(
        flow.findIndex((step) => step.id === role) + 1,
      )
    }
  })

  it('魔形女 + 爪牙继续在魔形女阶段立即确认狼人', () => {
    const check = findStep(
      { doppelganger: 1, minion: 1, 'dream-wolf': 1 },
      'doppelganger-minion-check',
    )
    expect(check?.introText).toContain('供魔形女爪牙确认')
    expect(check?.introText).toContain('所有狼人请保持闭眼并伸出拇指')
    expect(findStep({ doppelganger: 1, minion: 1 }, 'minion')?.introText).not.toContain(
      '魔形女',
    )
  })

  it('魔形女复制保镖、村民、猎人或皮匠不产生额外条件步骤', () => {
    for (const roleId of ['bodyguard', 'villager', 'hunter', 'tanner'] as RoleId[]) {
      const flow = generateNightFlow({ doppelganger: 1, [roleId]: 1 }, 10)
      expect(
        flow.filter(
          (step) =>
            step.kind === 'conditional' &&
            step.id !== 'doppelganger-immediate-action',
        ),
      ).toHaveLength(0)
    }
  })
})

describe('监护人与神器', () => {
  it('监护人和魔形女监护人完成后直接进入天亮', () => {
    const ids = generateNightFlow({ doppelganger: 1, curator: 1 }, 10).map(
      (step) => step.id,
    )
    expect(ids.indexOf('curator')).toBeLessThan(
      ids.indexOf('doppelganger-curator-check'),
    )
    expect(ids[ids.indexOf('doppelganger-curator-check') + 1]).toBe('dawn')
    expect(ids).not.toContain('artifact-reveal')
  })

  it('神器查看提示是 FinishedPage 的第一条结算提醒', () => {
    expect(getSettlementReminders({ curator: 1 })[0]).toBe(
      '获得神器的玩家，请立即秘密查看自己的神器，并按照神器效果结算。',
    )
  })
})

describe('准备与结算提醒', () => {
  it('魔形女组合会提示准备两个护盾和足够的神器', () => {
    expect(
      getSetupReminders({ doppelganger: 1, sentinel: 1, curator: 1 }),
    ).toEqual([
      '两个护盾 Token 已放在中央附近备用',
      '神器已洗混并面朝下放置',
      '神器数量足够两次随机抽取',
    ])
  })

  it('只显示本局选中身份相关的结算提醒', () => {
    const reminders = getSettlementReminders({
      hunter: 1,
      tanner: 1,
      bodyguard: 1,
      curator: 1,
    })
    expect(reminders).toHaveLength(4)
    expect(reminders.join('')).toContain('猎人死亡')
    expect(reminders.join('')).toContain('皮匠获胜')
    expect(reminders.join('')).toContain('保镖投票指向的玩家不会死亡')
    expect(reminders.join('')).toContain('神器效果结算')
    expect(getSettlementReminders({ seer: 1 })).toEqual([])
  })
})
