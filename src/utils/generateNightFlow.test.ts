import { describe, expect, it } from 'vitest'
import { ROLES } from '../config/roles'
import { generateNightFlow } from './generateNightFlow'

describe('基础版角色配置', () => {
  it('包含 12 种、共 16 张基础身份牌', () => {
    const baseRoles = ROLES.filter((role) => role.edition !== 'daybreak')

    expect(baseRoles).toHaveLength(12)
    expect(baseRoles.reduce((sum, role) => sum + role.maxCount, 0)).toBe(16)
    expect(baseRoles.map((role) => role.name)).toEqual([
      '魔形女',
      '狼人',
      '爪牙',
      '守夜人',
      '预言家',
      '强盗',
      '捣蛋鬼',
      '酒鬼',
      '失眠者',
      '村民',
      '猎人',
      '皮匠',
    ])
  })

  it('使用正确的身份牌数量上限', () => {
    expect(ROLES.find((role) => role.id === 'werewolf')?.maxCount).toBe(2)
    expect(ROLES.find((role) => role.id === 'mason')?.maxCount).toBe(2)
    expect(ROLES.find((role) => role.id === 'villager')?.maxCount).toBe(3)
    expect(
      ROLES.filter((role) => !['werewolf', 'mason', 'villager'].includes(role.id))
        .every((role) => role.maxCount === 1),
    ).toBe(true)
  })

  it('按基础版夜间顺序生成已选择角色', () => {
    const selection = Object.fromEntries(
      ROLES.filter((role) => role.edition !== 'daybreak').map((role) => [role.id, 1]),
    )
    const roleNames = generateNightFlow(selection, 10)
      .filter((step) => step.kind === 'role' || step.kind === 'group')
      .map((step) => step.name)

    expect(roleNames).toEqual([
      '魔形女',
      '狼人',
      '爪牙',
      '守夜人',
      '预言家',
      '强盗',
      '捣蛋鬼',
      '酒鬼',
      '失眠者',
    ])
  })

  it('村民、猎人、皮匠不会生成夜间角色阶段', () => {
    const flow = generateNightFlow({ villager: 3, hunter: 1, tanner: 1 }, 10)
    expect(flow.map((step) => step.name)).toEqual(['天黑', '天亮'])
  })
})

describe('generateNightFlow', () => {
  it('只生成已选择且需要夜间唤醒的角色', () => {
    const flow = generateNightFlow(
      { seer: 1, werewolf: 2, villager: 3, drunk: 1 },
      8,
    )

    expect(flow.map((step) => step.name)).toEqual([
      '天黑',
      '狼人',
      '预言家',
      '酒鬼',
      '天亮',
    ])
    expect(flow.find((step) => step.name === '狼人')?.selectedCount).toBe(2)
    expect(flow.find((step) => step.name === '预言家')?.duration).toBe(7)
    expect(flow[0].duration).toBe(0)
  })

  it('角色 defaultDuration 覆盖全局时长，未配置时使用全局时长', () => {
    const configured = generateNightFlow({ seer: 1 }, 13).find(
      (step) => step.roleId === 'seer',
    )
    const fallback = generateNightFlow({ doppelganger: 1 }, 13).find(
      (step) => step.roleId === 'doppelganger',
    )

    expect(configured?.duration).toBe(7)
    expect(fallback?.duration).toBe(13)
  })

  it('使用 V1.2.2 的角色与魔形女条件步骤独立行动时间', () => {
    const selection = Object.fromEntries(ROLES.map((role) => [role.id, 1]))
    const flow = generateNightFlow(selection, 10)
    const expectedRoleDurations = {
      werewolf: 5,
      minion: 5,
      mason: 4,
      seer: 7,
      robber: 6,
      troublemaker: 7,
      drunk: 5,
      insomniac: 4,
    }

    for (const [roleId, duration] of Object.entries(expectedRoleDurations)) {
      expect(flow.find((step) => step.roleId === roleId)?.duration).toBe(duration)
    }
    expect(
      flow.find(
        (step) => step.conditionalId === 'doppelganger-immediate-action',
      )?.duration,
    ).toBe(8)
    expect(
      flow.find(
        (step) => step.conditionalId === 'doppelganger-minion-check',
      )?.duration,
    ).toBe(5)
    expect(
      flow.find(
        (step) => step.conditionalId === 'doppelganger-insomniac-check',
      )?.duration,
    ).toBe(4)
  })
})

describe('魔形女条件主持步骤', () => {
  it('魔形女初始主持词只说明当前查看身份的动作', () => {
    const flow = generateNightFlow({ doppelganger: 1 }, 10)
    const doppelganger = flow.find((step) => step.roleId === 'doppelganger')

    expect(doppelganger?.introText).toBe(
      '魔形女请睁眼，查看一名其他玩家的身份牌。你现在成为该身份。',
    )
    expect(doppelganger?.introText).not.toContain('狼人')
    expect(doppelganger?.introText).not.toContain('守夜人')
    expect(doppelganger?.introText).not.toContain('失眠者')
  })

  it('魔形女立即行动步骤只提示预言家、强盗、捣蛋鬼和酒鬼', () => {
    const immediate = generateNightFlow({ doppelganger: 1 }, 10).find(
      (step) => step.conditionalId === 'doppelganger-immediate-action',
    )

    expect(immediate?.introText).toBe(
      '如果你是预言家、强盗、捣蛋鬼或酒鬼，请立即行动。',
    )
    expect(immediate?.introText).not.toContain('狼人')
    expect(immediate?.introText).not.toContain('守夜人')
    expect(immediate?.introText).not.toContain('失眠者')
    expect(immediate?.introText).not.toContain('村民')
  })

  it('魔形女和爪牙同时存在时生成独立的魔形女爪牙确认步骤', () => {
    const flow = generateNightFlow({ doppelganger: 1, minion: 1 }, 10)
    const minionCheck = flow.find(
      (step) => step.conditionalId === 'doppelganger-minion-check',
    )

    expect(minionCheck).toMatchObject({
      kind: 'conditional',
      duration: 5,
      outroText: '狼人收回拇指。魔形女请闭眼。',
    })
    expect(minionCheck?.introText).toContain('如果你是爪牙，请保持睁眼')
    expect(minionCheck?.introText).toContain('狼人请闭眼伸出拇指')
  })

  it('正常爪牙阶段不再唤醒成为爪牙的魔形女', () => {
    const minion = generateNightFlow(
      { doppelganger: 1, minion: 1 },
      10,
    ).find((step) => step.roleId === 'minion')

    expect(minion?.introText).toBe(
      '爪牙请睁眼。狼人请伸出拇指，供爪牙确认。',
    )
    expect(minion?.introText).not.toContain('魔形女')
  })

  it('魔形女和失眠者同时存在时在普通失眠者之后插入独立检查步骤', () => {
    const flow = generateNightFlow(
      { doppelganger: 1, insomniac: 1 },
      10,
    )
    const insomniacIndex = flow.findIndex((step) => step.roleId === 'insomniac')
    const checkIndex = flow.findIndex(
      (step) => step.conditionalId === 'doppelganger-insomniac-check',
    )

    expect(checkIndex).toBe(insomniacIndex + 1)
    expect(flow[checkIndex]).toMatchObject({
      kind: 'conditional',
      introText:
        '魔形女，如果你成为失眠者，请睁眼查看自己现在的身份。',
      outroText: '魔形女请闭眼。',
    })
  })

  it('正常失眠者阶段只唤醒正常失眠者', () => {
    const insomniac = generateNightFlow(
      { doppelganger: 1, insomniac: 1 },
      10,
    ).find((step) => step.roleId === 'insomniac')

    expect(insomniac?.introText).toBe(
      '失眠者请睁眼，查看自己现在的身份。',
    )
    expect(insomniac?.introText).not.toContain('魔形女')
  })

  it('没有魔形女时不生成任何魔形女条件步骤', () => {
    const flow = generateNightFlow({ minion: 1, insomniac: 1 }, 10)
    expect(flow.some((step) => step.kind === 'conditional')).toBe(false)
  })

  it('有魔形女但没有爪牙时不生成魔形女爪牙确认步骤', () => {
    const flow = generateNightFlow({ doppelganger: 1, seer: 1 }, 10)
    expect(
      flow.some(
        (step) => step.conditionalId === 'doppelganger-minion-check',
      ),
    ).toBe(false)
  })

  it('有魔形女但没有失眠者时不生成魔形女失眠者确认步骤', () => {
    const flow = generateNightFlow({ doppelganger: 1, minion: 1 }, 10)
    expect(
      flow.some(
        (step) => step.conditionalId === 'doppelganger-insomniac-check',
      ),
    ).toBe(false)
  })

  it('狼人和守夜人阶段仍会唤醒成为对应身份的魔形女', () => {
    const flow = generateNightFlow(
      { doppelganger: 1, werewolf: 2, mason: 2 },
      10,
    )
    const werewolf = flow.find((step) => step.roleId === 'werewolf')
    const mason = flow.find((step) => step.roleId === 'mason')

    expect(werewolf?.introText).toContain('成为狼人的魔形女')
    expect(mason?.introText).toContain('成为守夜人的魔形女')
  })

  it('没有魔形女时狼人和守夜人阶段不提及魔形女', () => {
    const flow = generateNightFlow({ werewolf: 2, mason: 2 }, 10)

    expect(flow.find((step) => step.roleId === 'werewolf')?.introText).not.toContain(
      '魔形女',
    )
    expect(flow.find((step) => step.roleId === 'mason')?.introText).not.toContain(
      '魔形女',
    )
  })

  it('普通预言家、强盗、捣蛋鬼和酒鬼阶段不提示魔形女', () => {
    const flow = generateNightFlow(
      {
        doppelganger: 1,
        seer: 1,
        robber: 1,
        troublemaker: 1,
        drunk: 1,
      },
      10,
    )

    for (const roleId of ['seer', 'robber', 'troublemaker', 'drunk']) {
      expect(flow.find((step) => step.roleId === roleId)?.introText).not.toContain(
        '魔形女',
      )
    }
  })
})
