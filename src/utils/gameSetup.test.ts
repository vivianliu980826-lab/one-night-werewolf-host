import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PLAYER_COUNT,
  sanitizePlayerCount,
  sanitizeRoleSelection,
  validateGameSetup,
} from './gameSetup'

describe('玩家人数与身份牌数量校验', () => {
  const nineCards = {
    werewolf: 2,
    minion: 1,
    seer: 1,
    robber: 1,
    troublemaker: 1,
    drunk: 1,
    villager: 2,
  } as const

  it('6 名玩家选择 9 张身份牌时通过', () => {
    expect(validateGameSetup(nineCards, 6)).toMatchObject({
      selectedCards: 9,
      requiredCards: 9,
      difference: 0,
      isValid: true,
    })
  })

  it('6 名玩家只选 8 张时不通过', () => {
    expect(
      validateGameSetup({ ...nineCards, villager: 1 }, 6),
    ).toMatchObject({ difference: 1, isValid: false })
  })

  it('6 名玩家选择 10 张时不通过', () => {
    expect(
      validateGameSetup({ ...nineCards, villager: 3 }, 6),
    ).toMatchObject({ difference: -1, isValid: false })
  })

  it('旧版 localStorage 角色数量会安全裁剪并补齐新角色', () => {
    const migrated = sanitizeRoleSelection({
      werewolf: 3,
      villager: 5,
      seer: 1,
      unknownRole: 99,
    })

    expect(migrated.werewolf).toBe(2)
    expect(migrated.villager).toBe(3)
    expect(migrated.seer).toBe(1)
    expect(migrated.mason).toBe(0)
    expect(migrated.doppelganger).toBe(0)
    expect('unknownRole' in migrated).toBe(false)
  })

  it('旧玩家人数缺失或越界时使用默认值或裁剪', () => {
    expect(sanitizePlayerCount(undefined)).toBe(DEFAULT_PLAYER_COUNT)
    expect(sanitizePlayerCount(2)).toBe(3)
    expect(sanitizePlayerCount(11)).toBe(10)
  })
})
