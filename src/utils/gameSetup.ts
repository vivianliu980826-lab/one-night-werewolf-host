import { ROLES } from '../config/roles'
import type { RoleSelection } from '../types/game'

export const MIN_PLAYERS = 3
export const MAX_PLAYERS = 10
export const CENTER_CARD_COUNT = 3
export const DEFAULT_PLAYER_COUNT = 6

export interface CenterCardContext {
  normalCenterCards: 3
  hasExtraCenterWolf: boolean
  totalCenterCards: 3 | 4
}

export function getCenterCardContext(selection: RoleSelection): CenterCardContext {
  const hasExtraCenterWolf = (selection['alpha-wolf'] ?? 0) > 0
  return {
    normalCenterCards: 3,
    hasExtraCenterWolf,
    totalCenterCards: hasExtraCenterWolf ? 4 : 3,
  }
}

export function sanitizePlayerCount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_PLAYER_COUNT
  }

  return Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, Math.round(value)))
}

export function sanitizeRoleSelection(value: unknown): RoleSelection {
  const stored =
    value && typeof value === 'object'
      ? (value as Record<string, unknown>)
      : {}

  return Object.fromEntries(
    ROLES.map((role) => {
      const rawCount = stored[role.id]
      const count =
        typeof rawCount === 'number' && Number.isFinite(rawCount)
          ? Math.floor(rawCount)
          : 0

      return [role.id, Math.min(role.maxCount, Math.max(0, count))]
    }),
  ) as RoleSelection
}

export function countSelectedCards(selection: RoleSelection): number {
  return ROLES.reduce(
    (sum, role) => sum + (selection[role.id] ?? 0),
    0,
  )
}

export interface GameSetupValidation {
  playerCount: number
  selectedCards: number
  requiredCards: number
  difference: number
  isValid: boolean
  alphaWolfExtraCardAvailable: boolean
  setupError: string | null
}

export function validateGameSetup(
  selection: RoleSelection,
  playerCount: number,
): GameSetupValidation {
  const safePlayerCount = sanitizePlayerCount(playerCount)
  const selectedCards = countSelectedCards(selection)
  const requiredCards = safePlayerCount + CENTER_CARD_COUNT
  const hasAlphaWolf = getCenterCardContext(selection).hasExtraCenterWolf
  const selectedOtherWolfCards =
    (selection.werewolf ?? 0) +
    (selection['mystic-wolf'] ?? 0) +
    (selection['dream-wolf'] ?? 0)
  const alphaWolfExtraCardAvailable = !hasAlphaWolf || selectedOtherWolfCards < 4
  const setupError = alphaWolfExtraCardAvailable
    ? null
    : '阿尔法狼需要额外准备一张未参与普通牌池的狼人身份牌。'

  return {
    playerCount: safePlayerCount,
    selectedCards,
    requiredCards,
    difference: requiredCards - selectedCards,
    isValid: selectedCards === requiredCards && alphaWolfExtraCardAvailable,
    alphaWolfExtraCardAvailable,
    setupError,
  }
}
