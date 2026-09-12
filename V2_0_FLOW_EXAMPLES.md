# V2.0.0 NightStep 实际生成示例

本文用于外部审查 `generateNightFlow()` 的实际输出。表中的 `step id`、`type`、`introText`、`outroText`、`duration` 和音频数组来自当前代码实际生成结果；`sourceRole`、`order` 和 `condition` 是对应 `NIGHT_STEP_DEFINITIONS` 的审查注释，因为运行时 `NightStep` 不重复保存 definition 的函数与排序值。

音频规则：

- “预生成 MP3”列列出该步骤实际配置的 `introHostAudio` / `outroHostAudio`。
- 音频数组为空时，预生成模式会直接用 Web Speech API 播放 `introText` / `outroText`。
- 有 MP3 映射时，MP3 播放失败仍会按 `HOST_AUDIO` 的对应文本 fallback 到 TTS。
- `ROLE_INTRO_SOUND` 架构保留，但当前 `ROLE_SOUND_ASSETS_READY = false`，所有步骤均安全跳过角色音效。

## 示例 A：复杂破晓阵容

普通身份牌：

```ts
{
  doppelganger: 1,
  sentinel: 1,
  'alpha-wolf': 1,
  'mystic-wolf': 1,
  'dream-wolf': 1,
  witch: 1,
  insomniac: 1,
  revealer: 1,
  curator: 1,
}
```

共 9 张普通身份牌，对应 6 名玩家 + 3 张中央牌。额外中央狼人牌不计入 9 张；普通狼人实体牌仍有剩余，可作为该额外牌。生成时 `actionDuration = 10`。

### 完整 NightStep[]

| # | step id | type | sourceRole | order | introText | outroText | duration | condition | 预生成 MP3 | fallback TTS | shield modifier | 魔形女条件阶段 |
|---:|---|---|---|---:|---|---|---:|---|---|---|---|---|
| 1 | `darkness` | `darkness` | — | 0 | 所有人请闭眼。天黑了。 | — | 0 | 始终 | INTRO `night-intro` | 仅 MP3 失败 | 否 | 否 |
| 2 | `doppelganger` | `role` | `doppelganger` | 10 | 魔形女请睁眼，查看一名其他玩家的身份牌。你现在成为该身份。 | — | 10 | 选择魔形女 | INTRO `doppelganger-intro` | 仅 MP3 失败 | 是 | 否 |
| 3 | `doppelganger-immediate-action` | `conditional` | `doppelganger` | 11 | 如果你现在成为了需要立即行动的角色，请立即执行该角色的行动。 | 魔形女请闭眼。 | 8 | 选择魔形女 | OUTRO `doppelganger-close`；INTRO 无 | INTRO 默认 TTS；OUTRO 仅失败时 | 是 | 是 |
| 4 | `sentinel` | `role` | `sentinel` | 20 | 哨兵请睁眼。给一名其他玩家的身份牌放置护盾。 | 哨兵请闭眼。 | 4 | 选择哨兵 | 无 | 是（INTRO/OUTRO） | 是 | 否 |
| 5 | `werewolf-group` | `group` | `werewolf` / `alpha-wolf` / `mystic-wolf` / `dream-wolf` | 30 | 除贪睡狼外的狼人，以及成为非贪睡狼人身份的魔形女请睁眼。贪睡狼，以及成为贪睡狼的魔形女请保持闭眼并伸出拇指。如果你没有看到其他狼人，也没有看到贪睡狼的拇指，可以查看一张中央牌。额外中央狼人牌也可以选择。 | 贪睡狼请收回拇指。狼人请闭眼。 | 5 | 任一狼人身份被选择 | 无 | 是（INTRO/OUTRO） | 是 | 否 |
| 6 | `alpha-wolf` | `role` | `alpha-wolf` | 40 | 阿尔法狼请睁眼。将中央狼人牌与一名没有护盾的其他非狼人玩家身份牌交换。不要查看。 | 阿尔法狼请闭眼。 | 6 | 选择阿尔法狼 | 无 | 是（INTRO/OUTRO） | 是 | 否 |
| 7 | `mystic-wolf` | `role` | `mystic-wolf` | 50 | 狼先知请睁眼。你可以查看一名没有护盾的其他玩家身份。 | 狼先知请闭眼。 | 4 | 选择狼先知 | 无 | 是（INTRO/OUTRO） | 是 | 否 |
| 8 | `witch` | `role` | `witch` | 120 | 女巫请睁眼。你可以查看一张中央牌；如果查看，必须与一名没有护盾的玩家身份牌交换。额外中央狼人牌也可以选择。 | 女巫请闭眼。 | 7 | 选择女巫 | 无 | 是（INTRO/OUTRO） | 是 | 否 |
| 9 | `insomniac` | `role` | `insomniac` | 160 | 失眠者请睁眼。如果你的身份牌没有护盾，查看自己现在的身份。 | 失眠者请闭眼。 | 4 | 选择失眠者 | 无（护盾动态变体） | 是（INTRO/OUTRO） | 是 | 否 |
| 10 | `doppelganger-insomniac-check` | `conditional` | `doppelganger` + `insomniac` | 161 | 魔形女，如果你成为失眠者，且身份牌没有护盾，请睁眼查看自己现在的身份。 | 魔形女请闭眼。 | 4 | 同时选择魔形女和失眠者 | OUTRO `doppelganger-insomniac-outro`；INTRO 无 | INTRO 默认 TTS；OUTRO 仅失败时 | 是 | 是 |
| 11 | `revealer` | `role` | `revealer` | 170 | 揭密者请睁眼。翻开一名没有护盾的其他玩家身份牌；如果是狼人或皮匠，请重新盖回。 | 揭密者请闭眼。 | 5 | 选择揭密者 | 无 | 是（INTRO/OUTRO） | 是 | 否 |
| 12 | `doppelganger-revealer-check` | `conditional` | `doppelganger` + `revealer` | 171 | 魔形女，如果你查看的是揭密者，请睁眼并翻开一张仍然面朝下的、没有护盾的玩家身份牌。如果是狼人或皮匠，请重新盖回。 | 魔形女请闭眼。 | 5 | 同时选择魔形女和揭密者 | 无 | 是（INTRO/OUTRO） | 是 | 是 |
| 13 | `curator` | `role` | `curator` | 180 | 监护人请睁眼。随机选择一枚神器，面朝下放在一名没有护盾的玩家身份牌上。 | 监护人请闭眼。 | 5 | 选择监护人 | 无 | 是（INTRO/OUTRO） | 是 | 否 |
| 14 | `doppelganger-curator-check` | `conditional` | `doppelganger` + `curator` | 181 | 魔形女，如果你查看的是监护人，请睁眼并随机放置一枚神器。不要放在已有神器或有护盾的身份牌上。 | 魔形女请闭眼。 | 5 | 同时选择魔形女和监护人 | 无 | 是（INTRO/OUTRO） | 是 | 是 |
| 15 | `artifact-reveal` | `artifact-reveal` | `curator` | 190 | 如果你获得了神器，请秘密查看自己的神器。 | — | 3 | 选择监护人 | 无 | 是（INTRO） | 是 | 否 |
| 16 | `dawn` | `dawn` | — | 200 | 天亮了。所有玩家请睁眼。 | — | 0 | 始终 | INTRO `dawn` | 仅 MP3 失败 | 否 | 否 |

### 关键审查结论

- `doppelganger-minion-check` 不生成，因为本阵容没有爪牙。
- 普通狼人未入池，但阿尔法狼、狼先知和贪睡狼会触发唯一的 `werewolf-group`。
- 贪睡狼没有独立步骤，只在狼人共同阶段闭眼伸拇指。
- 哨兵使业务步骤携带 `SHIELD_RULES_ACTIVE`，受影响角色的主持词已动态改写。
- 阿尔法狼使业务步骤携带 `EXTRA_CENTER_WOLF_ACTIVE`，狼人共同阶段和女巫主持词包含额外中央狼人牌提示。
- 正常失眠者、揭密者、监护人之后分别插入对应的魔形女条件步骤。
- 监护人和魔形女监护人都完成后，才进入 `artifact-reveal`。

## 示例 B：只选择基础版角色

本组使用 10 名玩家 + 3 张中央牌，共 13 张普通身份牌，并覆盖基础版全部会产生夜间行动的角色：

```ts
{
  doppelganger: 1,
  werewolf: 2,
  minion: 1,
  mason: 2,
  seer: 1,
  robber: 1,
  troublemaker: 1,
  drunk: 1,
  insomniac: 1,
  hunter: 1,
  tanner: 1,
}
```

生成时 `actionDuration = 10`。猎人和皮匠不产生夜间步骤。

### 完整 NightStep[]

| # | step id | type | sourceRole | order | introText | outroText | duration | condition | 预生成 MP3 | fallback TTS | shield modifier | 魔形女条件阶段 |
|---:|---|---|---|---:|---|---|---:|---|---|---|---|---|
| 1 | `darkness` | `darkness` | — | 0 | 所有人请闭眼。天黑了。 | — | 0 | 始终 | INTRO `night-intro` | 仅 MP3 失败 | 否 | 否 |
| 2 | `doppelganger` | `role` | `doppelganger` | 10 | 魔形女请睁眼，查看一名其他玩家的身份牌。你现在成为该身份。 | — | 10 | 选择魔形女 | INTRO `doppelganger-intro` | 仅 MP3 失败 | 否 | 否 |
| 3 | `doppelganger-immediate-action` | `conditional` | `doppelganger` | 11 | 如果你是预言家、强盗、捣蛋鬼或酒鬼，请立即行动。 | — | 8 | 选择魔形女 | INTRO `doppelganger-immediate` | 仅 MP3 失败 | 否 | 是 |
| 4 | `doppelganger-minion-check` | `conditional` | `doppelganger` + `minion` | 12 | 如果你是爪牙，请保持睁眼；否则请闭眼。狼人请闭眼伸出拇指，供魔形女爪牙确认。 | 狼人收回拇指。魔形女请闭眼。 | 5 | 同时选择魔形女和爪牙 | INTRO `doppelganger-minion-check`, `doppelganger-minion-wolves`；OUTRO `doppelganger-minion-close` | 仅 MP3 失败 | 否 | 是 |
| 5 | `werewolf-group` | `group` | `werewolf` | 30 | 狼人，以及成为狼人的魔形女，请睁眼，确认队友。单独一名狼人可查看一张中央牌。 | 狼人请闭眼。 | 5 | 选择普通狼人 | INTRO `werewolf-intro-doppelganger`, `werewolf-lone`；OUTRO `werewolf-outro` | 仅 MP3 失败 | 否 | 否 |
| 6 | `minion` | `role` | `minion` | 60 | 爪牙请睁眼。狼人请伸出拇指，供爪牙确认。 | 狼人收回拇指。爪牙请闭眼。 | 5 | 选择爪牙 | INTRO `minion-intro`；OUTRO `minion-outro` | 仅 MP3 失败 | 否 | 否 |
| 7 | `mason` | `role` | `mason` | 70 | 守夜人，以及成为守夜人的魔形女，请睁眼，确认彼此。 | 守夜人请闭眼。 | 4 | 选择守夜人 | INTRO `mason-intro-doppelganger`；OUTRO `mason-outro` | 仅 MP3 失败 | 否 | 否 |
| 8 | `seer` | `role` | `seer` | 80 | 预言家请睁眼。查看一名玩家，或两张中央牌。 | 预言家请闭眼。 | 7 | 选择预言家 | INTRO `seer-intro`；OUTRO `seer-outro` | 仅 MP3 失败 | 否 | 否 |
| 9 | `robber` | `role` | `robber` | 110 | 强盗请睁眼。与一名玩家交换身份牌，并查看你的新身份。 | 强盗请闭眼。 | 6 | 选择强盗 | INTRO `robber-intro`；OUTRO `robber-outro` | 仅 MP3 失败 | 否 | 否 |
| 10 | `troublemaker` | `role` | `troublemaker` | 130 | 捣蛋鬼请睁眼。交换另外两名玩家的身份牌。 | 捣蛋鬼请闭眼。 | 7 | 选择捣蛋鬼 | INTRO `troublemaker-intro`；OUTRO `troublemaker-outro` | 仅 MP3 失败 | 否 | 否 |
| 11 | `drunk` | `role` | `drunk` | 150 | 酒鬼请睁眼。与一张中央牌交换身份，不要查看新牌。 | 酒鬼请闭眼。 | 5 | 选择酒鬼 | INTRO `drunk-intro`；OUTRO `drunk-outro` | 仅 MP3 失败 | 否 | 否 |
| 12 | `insomniac` | `role` | `insomniac` | 160 | 失眠者请睁眼，查看自己现在的身份。 | 失眠者请闭眼。 | 4 | 选择失眠者 | INTRO `insomniac-intro`；OUTRO `insomniac-outro` | 仅 MP3 失败 | 否 | 否 |
| 13 | `doppelganger-insomniac-check` | `conditional` | `doppelganger` + `insomniac` | 161 | 魔形女，如果你成为失眠者，请睁眼查看自己现在的身份。 | 魔形女请闭眼。 | 4 | 同时选择魔形女和失眠者 | INTRO `doppelganger-insomniac-intro`；OUTRO `doppelganger-insomniac-outro` | 仅 MP3 失败 | 否 | 是 |
| 14 | `dawn` | `dawn` | — | 200 | 天亮了。所有玩家请睁眼。 | — | 0 | 始终 | INTRO `dawn` | 仅 MP3 失败 | 否 | 否 |

### 基础版回归结论

- 没有哨兵，因此不存在 `SHIELD_RULES_ACTIVE`，基础主持词不会被护盾变体替换。
- 没有阿尔法狼，因此不存在 `EXTRA_CENTER_WOLF_ACTIVE`，中央牌仍为固定三张。
- 没有破晓狼人，狼人共同阶段继续使用基础版 3 段正式 MP3。
- 全部基础版 NightStep 的 MP3 ID、顺序、行动时长和魔形女既有条件步骤与 V1.2 golden flow 一致。
- 不生成任何破晓角色、神器查看或魔形女破晓追加步骤。

