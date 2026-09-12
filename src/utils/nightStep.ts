import type { NightStep } from '../types/game'

export function isTimedNightStep(step: NightStep | undefined) {
  return Boolean(step && step.kind !== 'darkness' && step.kind !== 'dawn')
}
