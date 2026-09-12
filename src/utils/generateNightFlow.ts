import {
  createNightFlowContext,
  NIGHT_STEP_DEFINITIONS,
} from '../config/nightSteps'
import type { NightStep, RoleSelection } from '../types/game'

export function generateNightFlow(
  selection: RoleSelection,
  actionDuration: number,
): NightStep[] {
  const context = createNightFlowContext(selection, actionDuration)
  const hostedSteps = NIGHT_STEP_DEFINITIONS
    .filter((definition) => definition.condition(context))
    .sort((a, b) => a.order - b.order)
    .map((definition) => definition.create(context))

  return [
    {
      id: 'darkness',
      kind: 'darkness',
      name: '天黑',
      introText: '所有人请闭眼。天黑了。',
      outroText: '',
      introHostAudio: ['night-intro'],
      outroHostAudio: [],
      duration: 0,
    },
    ...hostedSteps,
    {
      id: 'dawn',
      kind: 'dawn',
      name: '天亮',
      introText: '天亮了。所有玩家请睁眼。',
      outroText: '',
      introHostAudio: ['dawn'],
      outroHostAudio: [],
      duration: 0,
    },
  ]
}
