# V2.0.0 外部代码审查报告

## 本次版本

- 版本号：`2.0.0`
- 版本名称：**V2.0.0 破晓扩展支持**
- 技术栈：React 18、TypeScript、Vite、Vitest、ESLint
- 应用形态：纯前端、Mobile First、无后端、无数据库、无付费 API
- 数据存储：浏览器 `localStorage`
- 音频：基础版 29 条本地主持 MP3 + Web Speech API fallback + 本地循环 BGM

## 修改文件

### 业务配置与类型

- `src/types/game.ts`：扩充为 23 个 `RoleId`；新增 `group`、`artifact-reveal` NightStep 类型、破晓条件步骤 ID、规则 modifier 和角色版本字段。
- `src/config/roles.ts`：集中维护基础版与破晓扩展全部 23 种角色、数量上限、独立行动时长、是否有独立夜间行动及 `soundEffect` 预留字段。
- `src/config/nightSteps.ts`：新增配置驱动的 NightStep 定义、上下文条件、动态主持词 resolver、狼人共同阶段、魔形女追加步骤及神器查看阶段。
- `src/config/hostAudio.ts`：保留全部基础版 29 条正式 MP3 映射；为新增魔形女条件 ID 提供空音频映射以触发 TTS fallback。

### 流程、校验与状态

- `src/utils/generateNightFlow.ts`：从角色式流程升级为按条件过滤、排序、实例化的 `NightStep[]` 生成器。
- `src/utils/nightStep.ts`：统一判断 role、group、conditional、artifact-reveal 是否属于行动倒计时步骤。
- `src/utils/gameSetup.ts`：新增 `CenterCardContext`、阿尔法狼额外实体狼人牌校验，同时保持普通牌“玩家人数 + 3”。
- `src/utils/gameGuidance.ts`：集中生成特殊准备、魔形女本局复制提示及天亮结算提醒。
- `src/hooks/hostFlowMachine.ts`：保留既有 phase 状态机，使新增 NightStep 类型复用同一套倒计时、暂停和 stale callback 防护。
- `src/hooks/useHostFlow.ts`：将 group、conditional、artifact-reveal 接入既有音频、震动、倒计时、导航和完成流程。

### 页面与样式

- `src/App.tsx`：向确认页与结束页传入本局选角。
- `src/pages/RoleSelectionPage.tsx`：角色卡片分为“基础版”和“破晓扩展”，增加阿尔法狼额外实体牌错误状态。
- `src/pages/FlowConfirmPage.tsx`：显示实际 NightStep 顺序、特殊准备清单和可折叠魔形女提示。
- `src/pages/HostPage.tsx`：兼容 group、conditional、artifact-reveal 的当前步骤与倒计时展示。
- `src/pages/FinishedPage.tsx`：按本局选角显示猎人、皮匠、保镖和监护人结算提醒。
- `src/styles/index.css`：增加角色分区、确认提醒和结算提醒样式；未改变黑色、暗红、米白视觉系统。

### 项目与测试

- `package.json`、`package-lock.json`：版本更新为 `2.0.0`。
- `README.md`：更新为 V2.0.0，并说明破晓扩展、实体组件和音频 fallback。
- `src/utils/daybreakNightFlow.test.ts`：新增 V2.0 角色、顺序、狼人、护盾、中央狼人牌、魔形女、神器、提醒及迁移测试。
- `src/utils/generateNightFlow.test.ts`：更新基础版测试，使其只统计基础版角色并兼容狼人 group step。
- `src/hooks/hostFlowMachine.test.ts`：增加 group、conditional、artifact-reveal 和天亮完成回归。
- `src/services/audioManager.test.ts`：增加扩展步骤无 MP3 时走 TTS 的测试。

## 23 个角色配置

角色元数据集中位于 `src/config/roles.ts`。`nightOrder` 表示其业务步骤相对位置；没有独立步骤的角色使用 `null`。狼人共同阶段由 `src/config/nightSteps.ts` 独立生成，不依赖单一角色卡。

| 版本 | ID | 中文名 | maxCount | 独立夜间步骤 | nightOrder | 行动时长 |
|---|---|---|---:|---|---:|---:|
| 基础版 | `doppelganger` | 魔形女 | 1 | 是 | 10 | 全局 fallback |
| 基础版 | `werewolf` | 狼人 | 2 | 进入狼人共同阶段 | 30 | 5 秒 |
| 基础版 | `minion` | 爪牙 | 1 | 是 | 60 | 5 秒 |
| 基础版 | `mason` | 守夜人 | 2 | 是 | 70 | 4 秒 |
| 基础版 | `seer` | 预言家 | 1 | 是 | 80 | 7 秒 |
| 基础版 | `robber` | 强盗 | 1 | 是 | 110 | 6 秒 |
| 基础版 | `troublemaker` | 捣蛋鬼 | 1 | 是 | 130 | 7 秒 |
| 基础版 | `drunk` | 酒鬼 | 1 | 是 | 150 | 5 秒 |
| 基础版 | `insomniac` | 失眠者 | 1 | 是 | 160 | 4 秒 |
| 基础版 | `villager` | 村民 | 3 | 否 | — | — |
| 基础版 | `hunter` | 猎人 | 1 | 否 | — | — |
| 基础版 | `tanner` | 皮匠 | 1 | 否 | — | — |
| 破晓 | `sentinel` | 哨兵 | 1 | 是 | 20 | 4 秒 |
| 破晓 | `alpha-wolf` | 阿尔法狼 | 1 | 是，另参与狼人共同阶段 | 40 | 6 秒 |
| 破晓 | `mystic-wolf` | 狼先知 | 1 | 是，另参与狼人共同阶段 | 50 | 4 秒 |
| 破晓 | `apprentice-seer` | 见习预言家 | 1 | 是 | 90 | 4 秒 |
| 破晓 | `paranormal-investigator` | 灵异侦探 | 1 | 是 | 100 | 7 秒 |
| 破晓 | `witch` | 女巫 | 1 | 是 | 120 | 7 秒 |
| 破晓 | `village-idiot` | 村庄白痴 | 1 | 是 | 140 | 7 秒 |
| 破晓 | `revealer` | 揭密者 | 1 | 是 | 170 | 5 秒 |
| 破晓 | `curator` | 监护人 | 1 | 是 | 180 | 5 秒 |
| 破晓 | `dream-wolf` | 贪睡狼 | 1 | 无独立步骤，参与狼人/爪牙群体提示 | — | — |
| 破晓 | `bodyguard` | 保镖 | 1 | 否 | — | — |

合计：基础版 12 种、16 张；破晓 11 种、11 张；总计 23 种、27 张普通身份牌。护盾、神器和额外中央狼人牌不计入这 27 张。

### 基础版 / 破晓分组

- 基础版：魔形女、狼人、爪牙、守夜人、预言家、强盗、捣蛋鬼、酒鬼、失眠者、村民、猎人、皮匠。
- 破晓扩展：哨兵、阿尔法狼、狼先知、见习预言家、灵异侦探、女巫、村庄白痴、揭密者、监护人、贪睡狼、保镖。

## NightStep 架构

`NightStep` 是主持状态机执行的业务步骤，不再假定“一角色 = 一阶段”。当前支持：

- `darkness`：天黑系统语音。
- `role`：单角色行动。
- `group`：狼人共同阶段。
- `conditional`：魔形女条件行动。
- `artifact-reveal`：神器获得者查看 Token 的系统行动步骤。
- `dawn`：天亮系统语音。

`NIGHT_STEP_DEFINITIONS` 为每个可生成步骤定义 `order`、`condition(context)` 和 `create(context)`。`generateNightFlow()` 只负责建立上下文、过滤条件、按顺序排序并实例化，页面不包含角色规则分支。

`NightFlowContext` 提供当前选角、全局 fallback 时长、角色存在性、`shieldActive`、`extraCenterWolfActive`、是否存在破晓角色和是否存在破晓狼人。动态台词在配置层根据上下文生成。

状态机仍保持：

```text
ROLE_INTRO_SOUND
→ ROLE_INTRO_SPEECH
→ ROLE_ACTION
→ ROLE_OUTRO_SPEECH
→ TRANSITION（350ms）
→ 下一 NightStep
```

本版本没有真实角色登场音效，`ROLE_INTRO_SOUND` 与 `soundEffect` 架构保留，但由 `ROLE_SOUND_ASSETS_READY = false` 安全跳过。

## 最终 wake order

```text
NIGHT INTRO
→ 魔形女
→ 魔形女立即行动提示
→ 魔形女爪牙条件阶段（魔形女 + 爪牙）
→ 哨兵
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
→ 魔形女-失眠者（条件）
→ 揭密者
→ 魔形女-揭密者（条件）
→ 监护人
→ 魔形女-监护人（条件）
→ 神器查看（有监护人时）
→ DAWN
```

未选择的角色和不满足的条件步骤全部跳过。村民、猎人、皮匠、保镖不生成夜间步骤；贪睡狼没有独立步骤。

## Werewolf group 如何实现

`werewolf-group` 是唯一的 `group` step。只要普通狼人、阿尔法狼、狼先知或贪睡狼中至少一种被选择就生成：

- 普通狼人、阿尔法狼、狼先知睁眼确认狼人。
- 贪睡狼保持闭眼并伸出拇指；结束时收回拇指。
- 魔形女成为普通狼人、阿尔法狼或狼先知时随睁眼狼人行动。
- 魔形女成为贪睡狼时保持闭眼并伸出拇指。
- 孤狼提示会提醒未看见其他狼人、也未看见贪睡狼拇指的狼人可查看中央牌。
- 存在阿尔法狼时，孤狼提示说明额外中央狼人牌也可选择。

阿尔法狼和狼先知仍在共同阶段后生成自己的独立行动步骤。贪睡狼不生成独立步骤，但正常爪牙阶段会要求“所有狼人”闭眼伸出拇指。

## Shield modifier 如何实现

只要本局普通牌池选择哨兵，就在 NightStep 上加入 `SHIELD_RULES_ACTIVE`。主持器无法知道护盾实际放在哪里，因此不记录目标玩家；受影响步骤使用动态台词提醒玩家自行避开护盾。

动态覆盖：预言家、狼先知、灵异侦探、强盗、女巫、捣蛋鬼、村庄白痴、酒鬼、失眠者、揭密者、监护人及相关魔形女后段条件步骤。

主要规则：有护盾的牌不能被查看、移动或放置神器；村庄白痴统一移动时让护盾牌保持不动。流程确认页在哨兵被选择时提示准备护盾；同时存在魔形女时提示准备两个护盾 Token。

## 破晓特殊角色逻辑

- 哨兵：给一名其他玩家的牌放置护盾，不能选择自己；其是否入池决定 `SHIELD_RULES_ACTIVE` 是否启用。
- 阿尔法狼：先参加狼人共同阶段，之后独立将额外中央狼人牌与一名其他非狼人玩家的牌交换，不查看交换牌；护盾启用时目标必须没有护盾。
- 狼先知：先参加狼人共同阶段，之后可查看一名其他玩家；护盾启用时只能查看没有护盾的玩家。
- 见习预言家：查看一张中央牌；存在阿尔法狼时，额外中央狼人牌也可选择。
- 灵异侦探：依次查看至多两名不同玩家；看到牌面狼人或皮匠后立即停止，并按规则改变阵营。看到牌面魔形女或灵异侦探时只按牌面判断；护盾牌不可查看。
- 女巫：可以不看中央牌；一旦查看就必须把该中央牌与一名玩家的身份牌交换。可选择自己，但有护盾的牌不能作为交换目标；额外中央狼人牌也属于可选中央牌。
- 村庄白痴：可以把除自己外的玩家牌统一向左或向右移动一位；不能混用方向，中央牌、自身牌和护盾牌不移动。
- 揭密者：翻开一名其他玩家的牌；若牌面是狼人或皮匠必须盖回，否则保持正面。魔形女和灵异侦探按实体牌面判断，护盾牌不可选择。
- 监护人：随机选择一枚面朝下神器并放到一名玩家牌上，不查看内容；已有神器或有护盾的牌不可重复放置。
- 贪睡狼：没有独立 NightStep；狼人共同阶段和爪牙确认阶段始终闭眼伸拇指。
- 保镖：没有夜间行动；投票指向的玩家不会死亡，若该玩家最高票则改为结算下一名票数最高且至少获得两票的玩家。

## Center Werewolf 如何实现

`getCenterCardContext()` 返回：

```ts
{
  normalCenterCards: 3,
  hasExtraCenterWolf: boolean,
  totalCenterCards: 3 | 4
}
```

选择阿尔法狼后：

- 普通牌数量仍严格等于“玩家人数 + 3”，额外中央狼人牌不计数。
- 流程确认页提示将一张未进入普通牌池的狼人牌横放在三张中央牌旁。
- 可用实体牌为普通狼人 ×2、狼先知 ×1、贪睡狼 ×1；四张若全部进入普通牌池，则阻止进入确认页。
- 预言家、见习预言家、女巫、酒鬼以及复制这些身份的魔形女均可把额外中央狼人牌作为中央牌选择。
- 阿尔法狼另有独立步骤，将该牌与一名其他非狼人玩家的牌交换；护盾存在时目标必须没有护盾。

## Artifact 系统如何实现

监护人选择后生成正常 `curator` step。魔形女与监护人同时存在时，在其后插入 `doppelganger-curator-check`。所有可能的监护人放置动作结束后生成 `artifact-reveal`：

> 如果你获得了神器，请秘密查看自己的神器。

该步骤持续 3 秒，不是角色步骤、没有角色音效。程序不记录获得者或神器内容，白天只在 FinishedPage 提醒按实体神器效果结算。六类实体神器的具体改变仍由玩家根据 Token 处理。

## Doppelgänger + Daybreak 映射表

网页不会询问或保存魔形女复制了什么，只按本局角色池插入可能需要的条件提示。

| 复制身份 | 当前处理 | 正常角色阶段是否再次行动 |
|---|---|---|
| 哨兵 | 魔形女立即行动提示；流程确认页说明属于立即行动 | 否 |
| 阿尔法狼 | 立即执行交换；狼人共同阶段作为狼人睁眼 | 正式 Alpha 步骤不再唤醒魔形女 |
| 狼先知 | 立即查看玩家；狼人共同阶段作为狼人睁眼 | 正式 Mystic 步骤不再唤醒魔形女 |
| 见习预言家 | 立即查看一张中央牌 | 否 |
| 灵异侦探 | 立即执行最多两次查看及阵营改变规则 | 否 |
| 女巫 | 立即执行查看/强制交换 | 否 |
| 村庄白痴 | 立即执行统一左移或右移 | 否 |
| 揭密者 | 不立即行动；正常揭密者结束后插入独立条件步骤 | 条件步骤中行动一次 |
| 监护人 | 不立即行动；正常监护人结束后插入独立条件步骤 | 条件步骤中行动一次 |
| 贪睡狼 | 不立即行动；狼人共同阶段闭眼伸拇指 | 无独立正式步骤 |
| 保镖 | 夜间无行动；继承白天保护能力 | 否 |

基础版既有分支保持不变：预言家/强盗/捣蛋鬼/酒鬼立即行动；爪牙在魔形女阶段立即确认狼人；狼人和守夜人随对应阶段；失眠者在正常失眠者之后独立提示；村民/猎人/皮匠夜间无额外行动。

## host audio fallback 机制

- `public/audio/host/` 中原有 29 条基础版 MP3 全部存在，文件名和 `HOST_AUDIO` 稳定 ID 一一对应。
- 无动态 modifier 的基础版步骤继续使用这些正式 MP3。
- 破晓角色、狼人破晓变体、护盾变体、额外中央狼人牌变体和新增魔形女条件步骤没有伪造 MP3，`introHostAudio` / `outroHostAudio` 为空，统一使用 Web Speech API。
- 如果有映射的 MP3 加载失败、媒体报错、格式不支持或 `play()` 被拒绝，`AudioManager` 会播放该音频配置的 fallback 文本。
- MP3 或 TTS Promise 完成前不会进入 `ROLE_ACTION`；OUTRO 完成前不会进入 `TRANSITION`。
- 播报期间沿用 BGM ducking；ACTION 使用遮音音量；天亮阶段淡出并在 COMPLETE 停止。
- 暂停/继续、重播、上一步/下一步继续使用现有 AudioManager 和 runId/attempt token，旧媒体回调不能推进新步骤。

## localStorage migration

没有更换或清空现有 key：

- `one-night-host.roles.v1`：`Partial<Record<RoleId, number>>`
- `one-night-host.player-count.v1`：3–10 的数字
- `one-night-host.settings.v1`：语速、音调、声线、主持模式/音量、默认时长、自动下一步、震动、BGM、角色音效设置

`sanitizeRoleSelection()` 现在遍历全部 23 个角色：

- V1.x 的基础版选角原样保留。
- 新增 11 个破晓角色在旧数据中自动补为 0。
- 未知 ID 被丢弃；无效值变为 0；超上限数量被裁剪。
- 玩家人数、音频设置、BGM 设置和主持语音设置均不清空。

## BASE GAME regression 测试结果

PASS。Golden flow 使用只包含基础版的完整选角，确认：

- 步骤顺序与 V1.2 一致。
- 魔形女立即行动、爪牙和失眠者条件步骤保持原位置。
- 狼人仍包含孤狼提示。
- 狼人/守夜人根据魔形女选择正确 MP3 变体。
- 每个基础步骤的 INTRO/OUTRO MP3 数组与原 29 条映射一致。
- 状态机 phase、350ms transition、倒计时、暂停、导航、重播、BGM loop/ducking 测试保持通过。

## 所有测试结果

最终自动化结果：12 个测试文件、113 项测试全部 PASS。

| 检查项 | 结果 | 说明 |
|---|---|---|
| `npm run test` 等价执行 | PASS | Vitest：12 files / 113 tests |
| `npm run lint` 等价执行 | PASS | ESLint 无错误、无警告 |
| TypeScript | PASS | `tsc -b` 无类型错误 |
| `npm run build` 等价执行 | PASS | TypeScript + Vite production build |
| 23 种角色 / 27 张普通牌 | PASS | 基础 12/16，破晓 11/11 |
| 全部 maxCount | PASS | 狼人 2、守夜人 2、村民 3，其余 1 |
| 基础版 golden flow | PASS | 完整步骤及主持 MP3 映射断言 |
| 完整 wake order | PASS | 包含 group、conditional、artifact-reveal |
| 贪睡狼 | PASS | 无独立步骤；狼人/爪牙提示正确 |
| 阿尔法狼普通牌计数 | PASS | 额外中央狼人牌不计入玩家 + 3 |
| 阿尔法狼实体牌校验 | PASS | 其余四张狼人牌均占用时阻止开始 |
| 阿尔法狼提醒和独立步骤 | PASS | 准备清单与 6 秒行动步骤 |
| 哨兵 / Shield modifier | PASS | 受影响角色动态台词覆盖 |
| 额外中央狼人牌角色 | PASS | Seer / Apprentice / Witch / Drunk |
| 魔形女 + Daybreak | PASS | 立即、狼人共同、后段条件及无行动映射 |
| 监护人 / 神器 | PASS | 正常、魔形女条件、神器查看顺序 |
| no-wake 角色 | PASS | Villager / Hunter / Tanner / Bodyguard；Dream 无独立步骤 |
| 扩展主持 TTS fallback | PASS | 空 MP3 映射直接调用 TTS |
| 基础 MP3 / 播放失败 fallback | PASS | 预生成模式、真实 ended、错误回退 |
| BGM loop / ducking | PASS | loop、ended 保底续播、遮音、淡出和停止 |
| 状态机扩展步骤 | PASS | group / conditional / artifact 均复用原 phase |
| pause / resume | PASS | 语音、ACTION、TRANSITION 和扩展步骤 |
| previous / next / stale callback | PASS | runId 与 attempt token 拦截旧回调 |
| replay | PASS | 主持媒体从头重播，不更改步骤 index |
| dawn completion | PASS | DAWN_SPEECH → COMPLETE，BGM 停止 |
| localStorage 旧数据 | PASS | 基础数据保留、新角色补 0、上限裁剪 |

移动端验收使用 Chromium 390×844 视口，等待页面脚本完成后实际操作：

- 首页：PASS，`scrollWidth = 390`。
- 角色选择页：PASS，23 个角色分区清晰，无横向溢出。
- 流程确认页：PASS，特殊准备与魔形女提示可阅读，无横向溢出。
- 主持页：PASS，逐个遍历实际 NightStep，控制栏底边始终在 844px 视口内，页面不滚动。
- FinishedPage：PASS，结算提醒和两个按钮完整显示，无横向溢出。
- 浏览器控制台：PASS，无 error 日志。

说明：当前隔离开发终端未提供 `npm` 可执行文件，最终验收通过项目锁定的同一套本地依赖直接执行了 Vitest、ESLint、TypeScript 和 Vite；对应逻辑与 `npm run test`、`npm run lint`、`npm run build` 中定义的命令一致。

## 已知问题

1. 破晓扩展和动态 modifier 主持词目前依赖设备 Web Speech API，音色、语速、停顿及后台行为会因 iOS Safari、Android Chrome 和系统中文声线而不同；这是本版本按需求保留的 fallback 方案。
2. 本版本没有制作扩展主持 MP3，也没有启用真实角色登场音效。`ROLE_INTRO_SOUND` 和 `soundEffect` 仅保留架构入口并安全跳过。
3. 主持器无法观察实体桌面，因此不知道护盾、神器、身份交换、灵异侦探看到的牌、揭密者翻开的牌或魔形女实际复制结果；它只能基于“角色是否入池”播放必要条件提示，最终执行由玩家负责。
4. 阿尔法狼额外牌校验依据产品内置的实体牌清单（普通狼人 ×2、狼先知 ×1、贪睡狼 ×1），无法识别玩家是否遗失实体牌或使用额外自制牌。
5. 神器内容和获得者不在网页中记录；神器改变身份、禁言或视线限制均需玩家按实体 Token 在白天执行。
6. 自动化浏览器验收使用 390×844 Chromium 仿真；iOS Safari 和 Android Chrome 的 TTS/媒体策略仍建议在真实设备上分别完成一局回归。
7. 项目目录当前不是 Git 工作树，因此无法从 Git 历史自动生成逐行版本差异；本报告的修改文件基于本次实现范围和当前源码整理。
