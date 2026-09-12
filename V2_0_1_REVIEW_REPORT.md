# V2.0.1 外部代码审查报告

## 本次版本

- 版本号：`2.0.1`
- 版本名称：**V2.0.1 破晓规则校正版**
- 技术栈：React 18、TypeScript、Vite、Vitest、ESLint
- 修改范围：仅校正《一夜狼人杀》基础版 +《破晓》扩展的夜间顺序、护盾规则、神器查看时点、可选能力措辞和狼人共同阶段主持节奏。
- 未修改：角色数量、玩家人数与身份牌数量校验、视觉风格、BGM 架构、29 条基础版主持 MP3、角色音效入口和主持主状态机。

## 本次修改文件

| 文件 | 用途 |
|---|---|
| `package.json` | 版本号更新为 `2.0.1`。 |
| `package-lock.json` | 同步根包版本号。 |
| `README.md` | 标记当前版本为 V2.0.1，并保留 V2.0 功能与运行说明。 |
| `src/types/game.ts` | 为 `NightStep` 增加可选的 `introSegments`；移除天亮前 `artifact-reveal` step 类型。 |
| `src/config/roles.ts` | 调整哨兵与魔形女顺序；修正破晓角色的可选能力主持词。 |
| `src/config/nightSteps.ts` | 调整实际 wake order；实现魔形女护盾动态台词、狼人多段提示；删除天亮前神器查看步骤。 |
| `src/utils/generateNightFlow.ts` | 保持统一生成器，输出的最后一个流程步骤为 `DAWN`，不再生成天亮前神器查看。 |
| `src/utils/nightStep.ts` | 与精简后的 `NightStep.kind` 对齐。 |
| `src/utils/gameGuidance.ts` | 将神器秘密查看改为 FinishedPage 的第一条天亮后提醒。 |
| `src/hooks/useHostFlow.ts` | 让单个 INTRO phase 顺序播放 `introSegments`，并把当前短句显示在主持页。 |
| `src/services/audioManager.ts` | 在既有 `playSpeech()` 中支持顺序 TTS 段落和段落开始回调；未建立第二套音频系统。 |
| `src/utils/daybreakNightFlow.test.ts` | 增加顺序、护盾、神器时点、措辞、狼人分段和基础版回归断言。 |
| `src/services/audioManager.test.ts` | 增加多段 TTS 必须顺序完成且不能提前推进的测试。 |
| `src/hooks/hostFlowMachine.test.ts` | 删除已废弃的天亮前 `artifact-reveal` 测试夹具，保留状态机回归。 |

## 规则校正结果

### 哨兵与魔形女顺序

`src/config/nightSteps.ts` 的关键顺序现为：

```text
NIGHT INTRO
→ 哨兵（order 10）
→ 魔形女（order 20）
→ 魔形女立即行动（order 21）
→ 魔形女爪牙条件阶段（order 22，满足条件时）
→ 狼人共同阶段（order 30）
→ 后续角色
```

`src/config/roles.ts` 同步使用哨兵 `nightOrder: 10`、魔形女 `nightOrder: 20`。实际流程由 `NIGHT_STEP_DEFINITIONS` 的 `order` 排序；没有选择哨兵时，魔形女仍是天黑后的第一个角色步骤，基础版流程相对顺序不变。

### 哨兵护盾与魔形女

选择哨兵后，`NightFlowContext.shieldActive` 为 `true`，所有生成步骤获得 `SHIELD_RULES_ACTIVE` modifier。

魔形女开场词动态改为：

> 魔形女请睁眼，查看一名没有护盾的其他玩家身份牌。你现在成为该身份。

由于这句话与现有 `doppelganger-intro.mp3` 不一致，有哨兵时该步骤的 `introHostAudio` 为 `[]`，预生成模式会安全使用 Web Speech API；无哨兵时继续使用原主持词及 `doppelganger-intro` MP3。

魔形女立即行动阶段还会明确提示：

> 有护盾的身份牌不能被查看或移动。

因此魔形女复制强盗、酒鬼、预言家、女巫等角色时同样遵守护盾限制；若魔形女自己的身份牌有护盾，也不能执行会查看或移动该受护盾身份牌的动作。网页不会记录护盾实际目标，规则由持牌玩家根据桌面实体 Token 自行判断。

### 神器查看时点

V2.0.0 的天亮前 `artifact-reveal` NightStep 已删除。当前有监护人的完整尾段为：

```text
监护人
→ 监护魔形女条件阶段（若同时存在魔形女）
→ DAWN_SPEECH：“天亮了。所有玩家请睁眼。”
→ FinishedPage / Discussion
```

FinishedPage 的第一条醒目提醒为：

> 获得神器的玩家，请立即秘密查看自己的神器，并按照神器效果结算。

该提醒发生在所有玩家睁眼之后，不属于 Night Wake Order，不播放角色音效，也没有角色 ACTION 倒计时。若同时有猎人、皮匠或保镖，其提醒排列在神器提醒之后。

### 可选能力与强制动作

已确认使用“可以”或等价非强制措辞：

- 哨兵：可以给一名其他玩家的身份牌放置护盾。
- 狼先知：可以查看一名其他玩家。
- 见习预言家：可以查看一张中央牌。
- 灵异侦探：最多可以依次查看两名玩家。
- 女巫：可以查看中央牌；一旦查看则必须完成交换。
- 村庄白痴：可以将除自己外的玩家身份牌全部向左或向右移动一位。
- 揭密者：可以翻开一名其他玩家的身份牌。
- 监护人：可以随机选择一枚神器并放置。
- 魔形女复制揭密者或监护人的条件步骤也保留可选措辞。

保持强制动作：

- 阿尔法狼必须将额外中央狼人牌与一名其他非狼人玩家身份牌交换。
- 酒鬼必须与一张中央牌交换且不能查看新牌。

基础版预言家、强盗、捣蛋鬼的既有文本和预生成 MP3 未被修改，因此本次没有新增需要重录的基础版主持音频。破晓动态文本仍按原计划使用 TTS fallback。

## 狼人共同阶段

`werewolf-group` 仍是一个 `group` NightStep，仍复用既有：

```text
ROLE_INTRO_SOUND
→ ROLE_INTRO_SPEECH
→ ROLE_ACTION
→ ROLE_OUTRO_SPEECH
→ TRANSITION
```

本次只为 `NightStep` 增加可选 `introSegments`。存在破晓狼人时，INTRO 可按局面生成短句并顺序播报，例如包含贪睡狼与阿尔法狼时：

1. 除贪睡狼外的狼人请睁眼。
2. 贪睡狼请保持闭眼并伸出拇指。
3. 狼人确认彼此。
4. 如果你没有看到其他狼人，也没有看到贪睡狼的拇指，可以查看一张中央牌。
5. 额外中央牌也可以选择。

存在魔形女时，只在相关短句加入成为狼人或贪睡狼的魔形女。`AudioManager.playSpeech()` 逐段等待 TTS 完成，全部段落结束后才完成同一个 `ROLE_INTRO_SPEECH`；主持页通过 `onSegmentStart` 只展示当前正在播报的短句。没有新增 phase 或第二套状态机。

基础版狼人步骤不使用 `introSegments`，继续使用已有 `werewolf-intro`、`werewolf-intro-doppelganger`、`werewolf-lone` 和 `werewolf-outro` MP3 映射。

## 最终 Night Wake Order

未选择的角色和未满足的条件步骤自动跳过：

```text
NIGHT INTRO
→ 哨兵
→ 魔形女
→ 魔形女立即行动
→ 魔形女爪牙条件阶段（魔形女 + 爪牙）
→ 狼人共同阶段
→ 阿尔法狼
→ 狼先知
→ 爪牙
→ 守夜人
→ 预言家
→ 见习预言家
→ 灵异侦探
→ 强盗
→ 女巫
→ 捣蛋鬼
→ 村庄白痴
→ 酒鬼
→ 失眠者
→ 魔形女失眠者条件阶段
→ 揭密者
→ 魔形女揭密者条件阶段
→ 监护人
→ 魔形女监护人条件阶段
→ DAWN
```

神器查看不在此列表中；它是 DAWN 完成后 FinishedPage 的结算提醒。村民、猎人、皮匠、保镖不产生夜间步骤；贪睡狼只参加狼人共同阶段，不产生独立角色步骤。

## 音频与状态机回归

- 基础版 29 条正式主持 MP3 未增加、删除、重命名或重新生成。
- 无动态规则的基础版主持继续优先使用 MP3；动态护盾和破晓主持词使用原 Web Speech API fallback。
- `introSegments` 在同一个 foreground attempt 中顺序播放；所有段落结束前主持 Promise 不 resolve，ACTION 倒计时不会开始。
- MP3/TTS 播放期间继续使用 `BGM_DUCKED`；ACTION 使用 `BGM_ACTION_MASKING`。
- BGM 保持同一 HTMLAudioElement、`loop = true`，角色切换不会重建或重新淡入。
- pause/resume 会暂停并恢复当前 MP3/TTS、冻结倒计时或过渡。
- previous/next 会停止当前前景音频，并通过 `runId`、audio attempt token 拦截旧 Promise、`ended` 与 timer callback。
- replay 只重播当前 phase 对应主持语音，不改变 step index；ACTION 中重播不重置倒计时。
- DAWN 开始时 BGM 淡出，`COMPLETE` 后完全停止。

## BASE GAME regression

PASS。只选择基础版角色时：

- 没有哨兵，因此魔形女仍是天黑后的第一个角色步骤。
- 魔形女原主持词和 `doppelganger-intro` MP3 保持不变。
- 狼人共同阶段不启用破晓 `introSegments`，原 MP3 映射不变。
- 魔形女立即行动、魔形女爪牙、狼人、爪牙、守夜人、预言家、强盗、捣蛋鬼、酒鬼、失眠者和魔形女失眠者的 golden flow 相对顺序不变。
- 天亮前不生成神器步骤；基础版原本也没有神器，因此无行为差异。
- 倒计时、350ms transition、BGM、pause/resume、previous/next、replay 与 stale callback 防护保持通过。

## 自动化测试结果

最终结果：12 个测试文件、126 项测试全部通过。

| 检查项 | 结果 | 说明 |
|---|---|---|
| `npm run test` 对应测试 | PASS | Vitest：12 files / 126 tests。 |
| `npm run lint` 对应检查 | PASS | ESLint 无错误。 |
| TypeScript | PASS | `tsc -b` 无类型错误。 |
| `npm run build` 对应构建 | PASS | TypeScript + Vite production build。 |
| Sentinel index < Doppelgänger index | PASS | 哨兵 order 10，魔形女 order 20。 |
| Sentinel + Doppelgänger 护盾台词 | PASS | 包含“没有护盾”，且禁用不匹配的魔形女 MP3。 |
| 无 Sentinel 的基础魔形女 | PASS | 原主持词与 `doppelganger-intro` MP3 不变。 |
| 魔形女立即行动护盾限制 | PASS | 明确禁止查看或移动护盾牌。 |
| Curator artifact 时点 | PASS | DAWN 前没有 artifact-reveal。 |
| Doppelgänger + Curator | PASS | 两次可能的神器放置结束后才进入 DAWN。 |
| 天亮后神器提醒 | PASS | FinishedPage 首条提醒为秘密查看神器。 |
| 可选技能主持词 | PASS | Sentinel / Village Idiot / Revealer / Curator 及其他可选角色使用“可以”。 |
| Alpha Wolf 强制交换 | PASS | 未改为可选。 |
| Drunk 强制交换 | PASS | 未改为可选。 |
| 狼人共同阶段短句 | PASS | `introSegments` 根据贪睡狼、魔形女和额外中央牌生成。 |
| 多段 TTS 推进 | PASS | 严格顺序；最后一段完成前不会推进。 |
| 基础版 golden flow | PASS | 无 Daybreak 角色时完整流程和 MP3 映射无回归。 |
| BGM loop / ducking | PASS | 循环、遮音、duck、天亮淡出与停止保持通过。 |
| pause / resume | PASS | 音频、ACTION 和 TRANSITION 均保持通过。 |
| previous / next | PASS | 目标步骤从头初始化，BGM 连续。 |
| replay | PASS | 不修改 index，不重置 ACTION 倒计时。 |
| stale callback | PASS | `runId` 与 attempt token 拦截旧回调。 |
| localStorage migration | PASS | 原 key 与数据结构未变，V1/V2 旧数据继续安全读取。 |

### 390×844 手机视口检查

- 首页、角色选择页、流程确认页和 FinishedPage：`scrollWidth = 390`，无横向溢出。
- 实际复杂阵容流程显示为“天黑 → 哨兵 → 魔形女 → 魔形女行动 → 魔形女爪牙 → 狼人 → … → 监护人 → 监护魔形女 → 天亮”，确认 DAWN 前没有神器查看。
- 狼人阶段页面只显示当前 `introSegments` 短句；主持控制栏底边为 844px，完整位于首屏，页面高度没有溢出。
- FinishedPage 的神器秘密查看提醒位于结算提醒第一项。
- 浏览器控制台无 error 日志。

说明：当前受控运行环境没有可直接调用的 `npm` 命令入口，因此验收使用项目锁定的同一套本地依赖直接执行 Vitest、ESLint、TypeScript 与 Vite。它们分别等价于 `npm run test`、`npm run lint`、`npm run build` 脚本中的实际命令。

## 已知问题

1. 主持器无法知道哨兵实际把护盾放在哪张实体身份牌上，也无法判断魔形女实际复制结果；动态提示由“本局是否包含该角色”决定，玩家必须根据桌面状态自行遵守护盾规则。
2. 有哨兵的魔形女台词、破晓角色、狼人破晓分段和其他动态 modifier 目前使用设备 Web Speech API。音色、节奏和页面进入后台后的行为会因 iOS Safari、Android Chrome 与系统中文声线而不同。
3. 破晓动态主持词没有对应正式 MP3；这是按本次“不生成新 MP3”的约束保留的 fallback。基础版 29 条 MP3 无需因本次修改重录。
4. 神器获得者和神器内容不在网页中记录。FinishedPage 只能统一提醒获得者在天亮后秘密查看并按实体 Token 结算。
5. 狼人多段 TTS 在系统语音模式或破晓动态流程中顺序播放；不同浏览器对句间停顿的处理可能略有差异，但不会提前进入 ACTION。
6. 自动化媒体测试使用浏览器对象 mock 验证 Promise、loop、ducking 和 stale callback；真实 iOS Safari 与 Android Chrome 的媒体策略仍建议各完成一局实机回归。
7. 项目目录不是 Git 工作树，因此无法从 Git 历史自动生成逐行版本 diff；本报告按当前源码与本次实现范围列出修改文件。
