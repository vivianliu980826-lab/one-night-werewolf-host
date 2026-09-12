import { ROLES } from '../config/roles'
import type { RoleId, RoleSelection } from '../types/game'

const has = (selection: RoleSelection, id: RoleId) =>
  (selection[id] ?? 0) > 0

const roleNames = (selection: RoleSelection, ids: RoleId[]) =>
  ids
    .filter((id) => has(selection, id))
    .map((id) => ROLES.find((role) => role.id === id)?.name)
    .filter((name): name is string => Boolean(name))

export interface DoppelgangerGuidance {
  label: string
  roles: string[]
}

export function getDoppelgangerGuidance(
  selection: RoleSelection,
): DoppelgangerGuidance[] {
  if (!has(selection, 'doppelganger')) return []
  return [
    {
      label: '立即行动',
      roles: roleNames(selection, [
        'seer', 'robber', 'troublemaker', 'drunk', 'sentinel', 'alpha-wolf',
        'mystic-wolf', 'apprentice-seer', 'paranormal-investigator', 'witch',
        'village-idiot',
      ]),
    },
    {
      label: '后续条件行动',
      roles: roleNames(selection, ['minion', 'insomniac', 'revealer', 'curator']),
    },
    {
      label: '后续狼人共同阶段',
      roles: roleNames(selection, ['werewolf', 'alpha-wolf', 'mystic-wolf', 'dream-wolf']),
    },
    {
      label: '后续守夜人阶段',
      roles: roleNames(selection, ['mason']),
    },
    {
      label: '夜间无需额外行动',
      roles: roleNames(selection, ['villager', 'hunter', 'tanner', 'bodyguard']),
    },
  ].filter((group) => group.roles.length > 0)
}

export function getSetupReminders(selection: RoleSelection): string[] {
  const reminders: string[] = []
  if (has(selection, 'sentinel')) {
    reminders.push(
      has(selection, 'doppelganger')
        ? '两个护盾 Token 已放在中央附近备用'
        : '护盾 Token 已放在中央附近',
    )
  }
  if (has(selection, 'alpha-wolf')) {
    reminders.push('额外中央狼人牌已横放在三张中央牌旁边')
  }
  if (has(selection, 'curator')) {
    reminders.push('神器已洗混并面朝下放置')
    if (has(selection, 'doppelganger')) {
      reminders.push('神器数量足够两次随机抽取')
    }
  }
  return reminders
}

export function getSettlementReminders(selection: RoleSelection): string[] {
  const reminders: string[] = []
  if (has(selection, 'curator')) reminders.push('获得神器的玩家，请立即秘密查看自己的神器，并按照神器效果结算。')
  if (has(selection, 'hunter')) reminders.push('猎人死亡时，其投票指向的玩家一同死亡。')
  if (has(selection, 'tanner')) reminders.push('皮匠死亡则皮匠获胜。')
  if (has(selection, 'bodyguard')) reminders.push('保镖投票指向的玩家不会死亡；改为结算下一名票数最高且至少获得两票的玩家。')
  return reminders
}
