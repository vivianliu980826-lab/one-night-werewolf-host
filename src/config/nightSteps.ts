import {
  getConditionalHostAudio,
  getRoleHostAudio,
  type HostAudioComposition,
} from './hostAudio'
import { ROLES } from './roles'
import type {
  HostAudioId,
  NightStep,
  RoleId,
  RoleSelection,
} from '../types/game'

export interface NightFlowContext {
  selection: RoleSelection
  actionDuration: number
  has: (id: RoleId) => boolean
  shieldActive: boolean
  extraCenterWolfActive: boolean
  hasDaybreakRole: boolean
  hasDaybreakWolf: boolean
}

interface NightStepDefinition {
  id: string
  order: number
  condition: (context: NightFlowContext) => boolean
  create: (context: NightFlowContext) => NightStep
}

const roleById = new Map(ROLES.map((role) => [role.id, role]))
const wolfIds: RoleId[] = ['werewolf', 'alpha-wolf', 'mystic-wolf', 'dream-wolf']

function modifiers(context: NightFlowContext): NightStep['modifiers'] {
  return [
    ...(context.shieldActive ? (['SHIELD_RULES_ACTIVE'] as const) : []),
    ...(context.extraCenterWolfActive ? (['EXTRA_CENTER_WOLF_ACTIVE'] as const) : []),
  ]
}

interface RoleStepOptions extends HostAudioComposition {
  introText?: string
}

function roleStep(
  context: NightFlowContext,
  roleId: RoleId,
  options: RoleStepOptions = {},
): NightStep {
  const role = roleById.get(roleId)
  if (!role) throw new Error(`Unknown role: ${roleId}`)
  const audio = getRoleHostAudio(roleId, context.selection, options)
  const configuredIntro =
    role.introTextWhenRoleSelected &&
    context.has(role.introTextWhenRoleSelected.roleId)
      ? role.introTextWhenRoleSelected.text
      : role.introText
  return {
    id: roleId,
    kind: 'role',
    name: role.name,
    roleId,
    selectedCount: context.selection[roleId] ?? 1,
    introText: options.introText ?? configuredIntro,
    outroText: role.outroText,
    introHostAudio: audio.intro,
    outroHostAudio: audio.outro,
    duration: role.defaultDuration ?? context.actionDuration,
    soundEffect: role.soundEffect ?? null,
    modifiers: modifiers(context),
  }
}

function conditionalStep(
  context: NightFlowContext,
  id: NonNullable<NightStep['conditionalId']>,
  name: string,
  introText: string,
  outroText: string,
  duration: number,
  introHostAudio: NightStep['introHostAudio'] = [],
  outroHostAudio: NightStep['outroHostAudio'] = [],
): NightStep {
  return {
    id,
    kind: 'conditional',
    conditionalId: id,
    name,
    introText,
    outroText,
    introHostAudio,
    outroHostAudio,
    duration,
    soundEffect: null,
    modifiers: modifiers(context),
  }
}

const centerSuffix = (context: NightFlowContext) =>
  context.extraCenterWolfActive ? '额外中央狼人牌也可以选择。' : ''

function wolfGroup(context: NightFlowContext): NightStep {
  const dream = context.has('dream-wolf')
  const doppel = context.has('doppelganger')
  const baseWerewolf = roleById.get('werewolf')
  const baseIntro =
    baseWerewolf?.introTextWhenRoleSelected && context.has('doppelganger')
      ? baseWerewolf.introTextWhenRoleSelected.text
      : baseWerewolf?.introText ?? ''
  const introSegments = context.hasDaybreakWolf
    ? [
        dream
          ? `除贪睡狼外的狼人${doppel ? '，以及成为非贪睡狼人身份的魔形女' : ''}请睁眼。`
          : `狼人${doppel ? '，以及成为狼人身份的魔形女' : ''}请睁眼。`,
        ...(dream
          ? [
              `贪睡狼${doppel ? '，以及成为贪睡狼的魔形女' : ''}请保持闭眼并伸出拇指。`,
            ]
          : []),
        '狼人确认彼此。',
        dream
          ? '如果你没有看到其他狼人，也没有看到贪睡狼的拇指，可以查看一张中央牌。'
          : '如果你没有看到其他狼人，可以查看一张中央牌。',
        ...(context.extraCenterWolfActive ? ['额外中央牌也可以选择。'] : []),
      ]
    : undefined
  const introText = context.hasDaybreakWolf
    ? '狼人确认彼此。孤狼可以查看一张中央牌。'
    : baseIntro
  const audio: { intro: HostAudioId[]; outro: HostAudioId[] } = dream
    ? {
        intro: [
          'werewolf-dream-open',
          'dream-wolf-thumb',
          'werewolf-group-confirm',
          'werewolf-lone-dream',
          ...(context.extraCenterWolfActive
            ? (['extra-center-wolf-option'] as const)
            : []),
        ],
        outro: ['werewolf-dream-outro'],
      }
    : getRoleHostAudio('werewolf', context.selection, {
        extraCenterWolfOption: context.extraCenterWolfActive,
      })
  return {
    id: 'werewolf-group',
    kind: 'group',
    name: '狼人',
    roleId: 'werewolf',
    introText,
    introSegments,
    outroText: dream ? '贪睡狼请收回拇指。狼人请闭眼。' : '狼人请闭眼。',
    introHostAudio: audio.intro,
    outroHostAudio: audio.outro,
    duration: 5,
    selectedCount: wolfIds.reduce((sum, id) => sum + (context.selection[id] ?? 0), 0),
    soundEffect: null,
    modifiers: modifiers(context),
  }
}

export const NIGHT_STEP_DEFINITIONS: NightStepDefinition[] = [
  {
    id: 'doppelganger', order: 20, condition: (c) => c.has('doppelganger'),
    create: (c) => roleStep(c, 'doppelganger', {
      introText: c.shieldActive
        ? '魔形女请睁眼，查看一名没有护盾的其他玩家身份牌。你现在成为该身份。'
        : undefined,
      shieldRule: c.shieldActive,
    }),
  },
  {
    id: 'doppelganger-immediate-action', order: 21, condition: (c) => c.has('doppelganger'),
    create: (c) => {
      const configured = getConditionalHostAudio(
        'doppelganger-immediate-action',
        c.selection,
        { extraCenterWolfOption: c.extraCenterWolfActive },
      )
      return conditionalStep(
        c, 'doppelganger-immediate-action', '魔形女行动',
        c.shieldActive
          ? '如果你现在成为了需要立即行动的角色，请立即执行该角色的行动。有护盾的身份牌不能被查看或移动。'
          : c.hasDaybreakRole
            ? '如果你现在成为了需要立即行动的角色，请立即执行该角色的行动。'
            : '如果你是预言家、强盗、捣蛋鬼或酒鬼，请立即行动。',
        c.has('minion') ? '' : '魔形女请闭眼。', 8,
        c.hasDaybreakRole
          ? [
              'doppelganger-immediate-daybreak',
              ...(c.extraCenterWolfActive
                ? (['extra-center-wolf-option'] as const)
                : []),
            ]
          : configured.intro,
        configured.outro,
      )
    },
  },
  {
    id: 'doppelganger-minion-check', order: 22,
    condition: (c) => c.has('doppelganger') && c.has('minion'),
    create: (c) => conditionalStep(
      c, 'doppelganger-minion-check', '爪牙魔形女',
      c.hasDaybreakWolf ? '如果你是爪牙，请保持睁眼；否则请闭眼。所有狼人请保持闭眼并伸出拇指，供魔形女爪牙确认。' : '如果你是爪牙，请保持睁眼；否则请闭眼。狼人请闭眼伸出拇指，供魔形女爪牙确认。',
      '狼人收回拇指。魔形女请闭眼。', 5,
      ['doppelganger-minion-check', 'doppelganger-minion-wolves'],
      ['doppelganger-minion-close'],
    ),
  },
  { id: 'sentinel', order: 10, condition: (c) => c.has('sentinel'), create: (c) => roleStep(c, 'sentinel') },
  { id: 'werewolf-group', order: 30, condition: (c) => wolfIds.some(c.has), create: wolfGroup },
  {
    id: 'alpha-wolf', order: 40, condition: (c) => c.has('alpha-wolf'),
    create: (c) => roleStep(c, 'alpha-wolf', {
      introText: c.shieldActive
        ? '阿尔法狼请睁眼。将中央狼人牌与一名没有护盾的其他非狼人玩家身份牌交换。不要查看。'
        : undefined,
      shieldRule: c.shieldActive,
    }),
  },
  {
    id: 'mystic-wolf', order: 50, condition: (c) => c.has('mystic-wolf'),
    create: (c) => roleStep(c, 'mystic-wolf', {
      introText: c.shieldActive
        ? '狼先知请睁眼。你可以查看一名没有护盾的其他玩家身份。'
        : undefined,
      shieldRule: c.shieldActive,
    }),
  },
  {
    id: 'minion', order: 60, condition: (c) => c.has('minion'),
    create: (c) => roleStep(c, 'minion', {
      introText: c.hasDaybreakWolf
        ? '爪牙请睁眼。所有狼人请保持闭眼并伸出拇指。'
        : undefined,
    }),
  },
  { id: 'mason', order: 70, condition: (c) => c.has('mason'), create: (c) => roleStep(c, 'mason') },
  {
    id: 'seer', order: 80, condition: (c) => c.has('seer'),
    create: (c) => roleStep(c, 'seer', {
      introText: c.shieldActive
        ? `预言家请睁眼。查看一名没有护盾的玩家，或两张中央牌。${centerSuffix(c)}`
        : c.extraCenterWolfActive
          ? `预言家请睁眼。查看一名玩家，或两张中央牌。${centerSuffix(c)}`
          : undefined,
      shieldRule: c.shieldActive,
      extraCenterWolfOption: c.extraCenterWolfActive,
    }),
  },
  {
    id: 'apprentice-seer', order: 90, condition: (c) => c.has('apprentice-seer'),
    create: (c) => roleStep(c, 'apprentice-seer', {
      introText: `见习预言家请睁眼。你可以查看一张中央牌。${centerSuffix(c)}`,
      extraCenterWolfOption: c.extraCenterWolfActive,
    }),
  },
  {
    id: 'paranormal-investigator', order: 100, condition: (c) => c.has('paranormal-investigator'),
    create: (c) => roleStep(c, 'paranormal-investigator', {
      introText: c.shieldActive
        ? '灵异侦探请睁眼。你最多可以依次查看两名没有护盾的不同玩家。看到狼人或皮匠时立即停止。'
        : undefined,
      shieldRule: c.shieldActive,
    }),
  },
  {
    id: 'robber', order: 110, condition: (c) => c.has('robber'),
    create: (c) => roleStep(c, 'robber', {
      introText: c.shieldActive
        ? '强盗请睁眼。如果你的身份牌没有护盾，可以与一名没有护盾的玩家交换身份牌，并查看新身份。'
        : undefined,
      shieldRule: c.shieldActive,
    }),
  },
  {
    id: 'witch', order: 120, condition: (c) => c.has('witch'),
    create: (c) => roleStep(c, 'witch', {
      introText: `女巫请睁眼。你可以查看一张中央牌；如果查看，必须与一名${c.shieldActive ? '没有护盾的' : ''}玩家身份牌交换。${centerSuffix(c)}`,
      shieldRule: c.shieldActive,
      extraCenterWolfOption: c.extraCenterWolfActive,
    }),
  },
  {
    id: 'troublemaker', order: 130, condition: (c) => c.has('troublemaker'),
    create: (c) => roleStep(c, 'troublemaker', {
      introText: c.shieldActive
        ? '捣蛋鬼请睁眼。交换另外两名没有护盾的玩家身份牌。'
        : undefined,
      shieldRule: c.shieldActive,
    }),
  },
  {
    id: 'village-idiot', order: 140, condition: (c) => c.has('village-idiot'),
    create: (c) => roleStep(c, 'village-idiot', {
      introText: c.shieldActive
        ? '村庄白痴请睁眼。你可以将除自己和有护盾牌外的玩家身份牌，全部向左或向右移动一位。'
        : undefined,
      shieldRule: c.shieldActive,
    }),
  },
  {
    id: 'drunk', order: 150, condition: (c) => c.has('drunk'),
    create: (c) => roleStep(c, 'drunk', {
      introText: c.shieldActive || c.extraCenterWolfActive
        ? `酒鬼请睁眼。${c.shieldActive ? '如果你的身份牌没有护盾，' : ''}与一张中央牌交换，不要查看新牌。${centerSuffix(c)}`
        : undefined,
      shieldRule: c.shieldActive,
      extraCenterWolfOption: c.extraCenterWolfActive,
    }),
  },
  {
    id: 'insomniac', order: 160, condition: (c) => c.has('insomniac'),
    create: (c) => roleStep(c, 'insomniac', {
      introText: c.shieldActive
        ? '失眠者请睁眼。如果你的身份牌没有护盾，查看自己现在的身份。'
        : undefined,
      shieldRule: c.shieldActive,
    }),
  },
  {
    id: 'doppelganger-insomniac-check', order: 161,
    condition: (c) => c.has('doppelganger') && c.has('insomniac'),
    create: (c) => {
      const audio = getConditionalHostAudio(
        'doppelganger-insomniac-check',
        c.selection,
        { shieldRule: c.shieldActive },
      )
      return conditionalStep(
        c,
        'doppelganger-insomniac-check',
        '失眠魔形女',
        c.shieldActive
          ? '魔形女，如果你成为失眠者，且身份牌没有护盾，请睁眼查看自己现在的身份。'
          : '魔形女，如果你成为失眠者，请睁眼查看自己现在的身份。',
        '魔形女请闭眼。',
        4,
        audio.intro,
        audio.outro,
      )
    },
  },
  {
    id: 'revealer', order: 170, condition: (c) => c.has('revealer'),
    create: (c) => roleStep(c, 'revealer', {
      introText: c.shieldActive
        ? '揭密者请睁眼。你可以翻开一名没有护盾的其他玩家身份牌；如果是狼人或皮匠，请重新盖回。'
        : undefined,
      shieldRule: c.shieldActive,
    }),
  },
  {
    id: 'doppelganger-revealer-check', order: 171,
    condition: (c) => c.has('doppelganger') && c.has('revealer'),
    create: (c) => {
      const audio = getConditionalHostAudio(
        'doppelganger-revealer-check',
        c.selection,
        { shieldRule: c.shieldActive },
      )
      return conditionalStep(
        c,
        'doppelganger-revealer-check',
        '揭密魔形女',
        `魔形女，如果你查看的是揭密者，请睁眼。你可以翻开一张仍然面朝下${c.shieldActive ? '且没有护盾' : ''}的玩家身份牌。如果是狼人或皮匠，请重新盖回。`,
        '魔形女请闭眼。',
        5,
        audio.intro,
        audio.outro,
      )
    },
  },
  {
    id: 'curator', order: 180, condition: (c) => c.has('curator'),
    create: (c) => roleStep(c, 'curator', {
      introText: c.shieldActive
        ? '监护人请睁眼。你可以随机选择一枚神器，面朝下放在一名没有护盾的玩家身份牌上。'
        : undefined,
      shieldRule: c.shieldActive,
    }),
  },
  {
    id: 'doppelganger-curator-check', order: 181,
    condition: (c) => c.has('doppelganger') && c.has('curator'),
    create: (c) => {
      const audio = getConditionalHostAudio(
        'doppelganger-curator-check',
        c.selection,
        { shieldRule: c.shieldActive },
      )
      return conditionalStep(
        c,
        'doppelganger-curator-check',
        '监护魔形女',
        `魔形女，如果你查看的是监护人，请睁眼。你可以随机放置一枚神器。不要放在已有神器${c.shieldActive ? '或有护盾' : ''}的身份牌上。`,
        '魔形女请闭眼。',
        5,
        audio.intro,
        audio.outro,
      )
    },
  },
]

export function createNightFlowContext(selection: RoleSelection, actionDuration: number): NightFlowContext {
  const has = (id: RoleId) => (selection[id] ?? 0) > 0
  return {
    selection,
    actionDuration,
    has,
    shieldActive: has('sentinel'),
    extraCenterWolfActive: has('alpha-wolf'),
    hasDaybreakRole: ROLES.some((role) => role.edition === 'daybreak' && has(role.id)),
    hasDaybreakWolf: (['alpha-wolf', 'mystic-wolf', 'dream-wolf'] as RoleId[]).some(has),
  }
}
