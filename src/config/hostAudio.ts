import type {
  ConditionalStepId,
  HostAudioId,
  RoleId,
  RoleSelection,
} from '../types/game'
import { publicAssetPath } from '../utils/publicAssetPath'

export interface HostAudioDefinition {
  id: HostAudioId
  src: string
  fallbackText: string
}

interface StepHostAudio {
  intro: HostAudioId[]
  outro: HostAudioId[]
  introWhenRoleSelected?: {
    roleId: RoleId
    audio: HostAudioId[]
  }
  outroWhenRoleSelected?: {
    roleId: RoleId
    audio: HostAudioId[]
  }
}

export interface HostAudioComposition {
  shieldRule?: boolean
  extraCenterWolfOption?: boolean
}

const hostAudio = <T extends HostAudioId>(
  id: T,
  fallbackText: string,
): HostAudioDefinition => ({
  id,
  src: publicAssetPath(`audio/host/${id}.mp3`),
  fallbackText,
})

// 正式主持音频的路径和逐段 TTS fallback 文本集中维护在这里。
export const HOST_AUDIO: Record<HostAudioId, HostAudioDefinition> = {
  'night-intro': hostAudio('night-intro', '所有人请闭眼。天黑了。'),
  dawn: hostAudio('dawn', '天亮了。所有玩家请睁眼。'),
  'doppelganger-intro': hostAudio(
    'doppelganger-intro',
    '魔形女请睁眼，查看一名其他玩家的身份牌。你现在成为该身份。',
  ),
  'doppelganger-immediate': hostAudio(
    'doppelganger-immediate',
    '如果你是预言家、强盗、捣蛋鬼或酒鬼，请立即行动。',
  ),
  'doppelganger-close': hostAudio('doppelganger-close', '魔形女请闭眼。'),
  'doppelganger-minion-check': hostAudio(
    'doppelganger-minion-check',
    '如果你是爪牙，请保持睁眼；否则请闭眼。',
  ),
  'doppelganger-minion-wolves': hostAudio(
    'doppelganger-minion-wolves',
    '狼人请闭眼伸出拇指，供魔形女爪牙确认。',
  ),
  'doppelganger-minion-close': hostAudio(
    'doppelganger-minion-close',
    '狼人收回拇指。魔形女请闭眼。',
  ),
  'werewolf-intro': hostAudio('werewolf-intro', '狼人请睁眼，确认队友。'),
  'werewolf-intro-doppelganger': hostAudio(
    'werewolf-intro-doppelganger',
    '狼人，以及成为狼人的魔形女，请睁眼，确认队友。',
  ),
  'werewolf-lone': hostAudio(
    'werewolf-lone',
    '如果你没有看到其他狼人，可以查看一张中央牌。',
  ),
  'werewolf-outro': hostAudio('werewolf-outro', '狼人请闭眼。'),
  'minion-intro': hostAudio(
    'minion-intro',
    '爪牙请睁眼。狼人请伸出拇指，供爪牙确认。',
  ),
  'minion-outro': hostAudio(
    'minion-outro',
    '狼人收回拇指。爪牙请闭眼。',
  ),
  'mason-intro': hostAudio('mason-intro', '守夜人请睁眼，确认彼此。'),
  'mason-intro-doppelganger': hostAudio(
    'mason-intro-doppelganger',
    '守夜人，以及成为守夜人的魔形女，请睁眼，确认彼此。',
  ),
  'mason-outro': hostAudio('mason-outro', '守夜人请闭眼。'),
  'seer-intro': hostAudio(
    'seer-intro',
    '预言家请睁眼。查看一名玩家，或两张中央牌。',
  ),
  'seer-outro': hostAudio('seer-outro', '预言家请闭眼。'),
  'robber-intro': hostAudio(
    'robber-intro',
    '强盗请睁眼。与一名玩家交换身份牌，并查看你的新身份。',
  ),
  'robber-outro': hostAudio('robber-outro', '强盗请闭眼。'),
  'troublemaker-intro': hostAudio(
    'troublemaker-intro',
    '捣蛋鬼请睁眼。交换另外两名玩家的身份牌。',
  ),
  'troublemaker-outro': hostAudio('troublemaker-outro', '捣蛋鬼请闭眼。'),
  'drunk-intro': hostAudio(
    'drunk-intro',
    '酒鬼请睁眼。与一张中央牌交换身份，不要查看新牌。',
  ),
  'drunk-outro': hostAudio('drunk-outro', '酒鬼请闭眼。'),
  'insomniac-intro': hostAudio(
    'insomniac-intro',
    '失眠者请睁眼，查看自己现在的身份。',
  ),
  'insomniac-outro': hostAudio('insomniac-outro', '失眠者请闭眼。'),
  'doppelganger-insomniac-intro': hostAudio(
    'doppelganger-insomniac-intro',
    '魔形女，如果你成为失眠者，请睁眼查看自己现在的身份。',
  ),
  'doppelganger-insomniac-outro': hostAudio(
    'doppelganger-insomniac-outro',
    '魔形女请闭眼。',
  ),
  'sentinel-intro': hostAudio(
    'sentinel-intro',
    '哨兵请睁眼。你可以给一名其他玩家的身份牌放置护盾。',
  ),
  'sentinel-outro': hostAudio('sentinel-outro', '哨兵请闭眼。'),
  'alpha-wolf-intro': hostAudio(
    'alpha-wolf-intro',
    '阿尔法狼请睁眼。将中央狼人牌与一名其他非狼人玩家的身份牌交换。不要查看。',
  ),
  'alpha-wolf-outro': hostAudio('alpha-wolf-outro', '阿尔法狼请闭眼。'),
  'mystic-wolf-intro': hostAudio(
    'mystic-wolf-intro',
    '狼先知请睁眼。你可以查看一名其他玩家的身份。',
  ),
  'mystic-wolf-outro': hostAudio('mystic-wolf-outro', '狼先知请闭眼。'),
  'apprentice-seer-intro': hostAudio(
    'apprentice-seer-intro',
    '见习预言家请睁眼。你可以查看一张中央牌。',
  ),
  'apprentice-seer-outro': hostAudio(
    'apprentice-seer-outro',
    '见习预言家请闭眼。',
  ),
  'paranormal-investigator-intro': hostAudio(
    'paranormal-investigator-intro',
    '灵异侦探请睁眼。你最多可以依次查看两名不同玩家。看到狼人或皮匠时立即停止。',
  ),
  'paranormal-investigator-outro': hostAudio(
    'paranormal-investigator-outro',
    '灵异侦探请闭眼。',
  ),
  'witch-intro': hostAudio(
    'witch-intro',
    '女巫请睁眼。你可以查看一张中央牌；如果查看，必须与一名玩家的身份牌交换。',
  ),
  'witch-outro': hostAudio('witch-outro', '女巫请闭眼。'),
  'village-idiot-intro': hostAudio(
    'village-idiot-intro',
    '村庄白痴请睁眼。你可以将除自己外的玩家身份牌全部向左或向右移动一位。',
  ),
  'village-idiot-outro': hostAudio(
    'village-idiot-outro',
    '村庄白痴请闭眼。',
  ),
  'revealer-intro': hostAudio(
    'revealer-intro',
    '揭密者请睁眼。你可以翻开一名其他玩家的身份牌；如果是狼人或皮匠，请重新盖回。',
  ),
  'revealer-outro': hostAudio('revealer-outro', '揭密者请闭眼。'),
  'curator-intro': hostAudio(
    'curator-intro',
    '监护人请睁眼。你可以随机选择一枚神器，面朝下放在一名玩家的身份牌上。',
  ),
  'curator-outro': hostAudio('curator-outro', '监护人请闭眼。'),
  'shield-rule': hostAudio(
    'shield-rule',
    '有护盾的身份牌不能被查看、移动或放置神器。',
  ),
  'werewolf-dream-open': hostAudio(
    'werewolf-dream-open',
    '除贪睡狼外的狼人请睁眼。',
  ),
  'dream-wolf-thumb': hostAudio(
    'dream-wolf-thumb',
    '贪睡狼请保持闭眼并伸出拇指。',
  ),
  'werewolf-group-confirm': hostAudio(
    'werewolf-group-confirm',
    '狼人确认彼此。',
  ),
  'werewolf-lone-dream': hostAudio(
    'werewolf-lone-dream',
    '如果你没有看到其他狼人，也没有看到贪睡狼的拇指，可以查看一张中央牌。',
  ),
  'extra-center-wolf-option': hostAudio(
    'extra-center-wolf-option',
    '额外中央牌也可以选择。',
  ),
  'werewolf-dream-outro': hostAudio(
    'werewolf-dream-outro',
    '贪睡狼请收回拇指。狼人请闭眼。',
  ),
  'doppelganger-immediate-daybreak': hostAudio(
    'doppelganger-immediate-daybreak',
    '如果你现在成为了需要立即行动的角色，请立即执行该角色的行动。',
  ),
  'doppelganger-revealer-intro': hostAudio(
    'doppelganger-revealer-intro',
    '魔形女，如果你查看的是揭密者，请睁眼。你可以翻开一张仍然面朝下的玩家身份牌。如果是狼人或皮匠，请重新盖回。',
  ),
  'doppelganger-curator-intro': hostAudio(
    'doppelganger-curator-intro',
    '魔形女，如果你查看的是监护人，请睁眼。你可以随机放置一枚神器。不要放在已有神器的身份牌上。',
  ),
}

const ROLE_HOST_AUDIO: Partial<Record<RoleId, StepHostAudio>> = {
  doppelganger: {
    intro: ['doppelganger-intro'],
    outro: [],
  },
  werewolf: {
    intro: ['werewolf-intro', 'werewolf-lone'],
    introWhenRoleSelected: {
      roleId: 'doppelganger',
      audio: ['werewolf-intro-doppelganger', 'werewolf-lone'],
    },
    outro: ['werewolf-outro'],
  },
  minion: { intro: ['minion-intro'], outro: ['minion-outro'] },
  mason: {
    intro: ['mason-intro'],
    introWhenRoleSelected: {
      roleId: 'doppelganger',
      audio: ['mason-intro-doppelganger'],
    },
    outro: ['mason-outro'],
  },
  seer: { intro: ['seer-intro'], outro: ['seer-outro'] },
  robber: { intro: ['robber-intro'], outro: ['robber-outro'] },
  troublemaker: {
    intro: ['troublemaker-intro'],
    outro: ['troublemaker-outro'],
  },
  drunk: { intro: ['drunk-intro'], outro: ['drunk-outro'] },
  insomniac: {
    intro: ['insomniac-intro'],
    outro: ['insomniac-outro'],
  },
  sentinel: { intro: ['sentinel-intro'], outro: ['sentinel-outro'] },
  'alpha-wolf': {
    intro: ['alpha-wolf-intro'],
    outro: ['alpha-wolf-outro'],
  },
  'mystic-wolf': {
    intro: ['mystic-wolf-intro'],
    outro: ['mystic-wolf-outro'],
  },
  'apprentice-seer': {
    intro: ['apprentice-seer-intro'],
    outro: ['apprentice-seer-outro'],
  },
  'paranormal-investigator': {
    intro: ['paranormal-investigator-intro'],
    outro: ['paranormal-investigator-outro'],
  },
  witch: { intro: ['witch-intro'], outro: ['witch-outro'] },
  'village-idiot': {
    intro: ['village-idiot-intro'],
    outro: ['village-idiot-outro'],
  },
  revealer: { intro: ['revealer-intro'], outro: ['revealer-outro'] },
  curator: { intro: ['curator-intro'], outro: ['curator-outro'] },
}

const CONDITIONAL_HOST_AUDIO: Record<ConditionalStepId, StepHostAudio> = {
  'doppelganger-immediate-action': {
    intro: ['doppelganger-immediate'],
    outro: ['doppelganger-close'],
    outroWhenRoleSelected: { roleId: 'minion', audio: [] },
  },
  'doppelganger-minion-check': {
    intro: ['doppelganger-minion-check', 'doppelganger-minion-wolves'],
    outro: ['doppelganger-minion-close'],
  },
  'doppelganger-insomniac-check': {
    intro: ['doppelganger-insomniac-intro'],
    outro: ['doppelganger-insomniac-outro'],
  },
  'doppelganger-revealer-check': {
    intro: ['doppelganger-revealer-intro'],
    outro: ['doppelganger-close'],
  },
  'doppelganger-curator-check': {
    intro: ['doppelganger-curator-intro'],
    outro: ['doppelganger-close'],
  },
}

function resolveStepHostAudio(
  mapping: StepHostAudio,
  selection: RoleSelection,
) {
  const intro =
    mapping.introWhenRoleSelected &&
    (selection[mapping.introWhenRoleSelected.roleId] ?? 0) > 0
      ? mapping.introWhenRoleSelected.audio
      : mapping.intro
  const outro =
    mapping.outroWhenRoleSelected &&
    (selection[mapping.outroWhenRoleSelected.roleId] ?? 0) > 0
      ? mapping.outroWhenRoleSelected.audio
      : mapping.outro
  return { intro, outro }
}

function composeStepHostAudio(
  audio: { intro: HostAudioId[]; outro: HostAudioId[] },
  composition: HostAudioComposition,
) {
  return {
    intro: [
      ...audio.intro,
      ...(composition.shieldRule ? (['shield-rule'] as const) : []),
      ...(composition.extraCenterWolfOption
        ? (['extra-center-wolf-option'] as const)
        : []),
    ],
    outro: audio.outro,
  }
}

export function getRoleHostAudio(
  roleId: RoleId,
  selection: RoleSelection,
  composition: HostAudioComposition = {},
) {
  const mapping = ROLE_HOST_AUDIO[roleId]
  if (!mapping) return { intro: [], outro: [] }

  return composeStepHostAudio(
    resolveStepHostAudio(mapping, selection),
    composition,
  )
}

export function getConditionalHostAudio(
  conditionalId: ConditionalStepId,
  selection: RoleSelection,
  composition: HostAudioComposition = {},
) {
  return composeStepHostAudio(
    resolveStepHostAudio(CONDITIONAL_HOST_AUDIO[conditionalId], selection),
    composition,
  )
}

export function getHostAudio(id: HostAudioId) {
  return HOST_AUDIO[id] ?? null
}
