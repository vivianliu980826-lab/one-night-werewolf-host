# V1.1 外部代码审查报告

## 本次版本

- 版本号：`1.1.0`
- 版本名称：**V1.1 基础规则与主持流程修正版**
- 项目类型：React + TypeScript + Vite 纯前端响应式 Web App
- 数据存储：浏览器 `localStorage`
- 语音能力：浏览器原生 Web Speech API（`window.speechSynthesis`）
- 服务端依赖：无

## 相比 V1.0 修改内容

### 新增

- 新增基础版角色“魔形女”和“守夜人”，角色库补全为 12 种、16 张身份牌。
- 新增魔形女配置字段 `specialRule`、`specialBehavior`，并预留 `soundEffect` 字段。
- 新增 3–10 人玩家人数设置及独立的 `localStorage` 存储。
- 新增“身份牌总数必须等于玩家人数 + 3 张中央牌”的强校验。
- 新增 `gameSetup.ts`，集中处理玩家人数、牌数统计、校验及旧数据清洗。
- 新增显式主持状态机 `hostFlowMachine.ts` 及对应单元测试。
- 新增 `ROLE_INTRO_SOUND` 阶段，为后续配置驱动的角色音效预留入口；本版本不包含音效文件。
- 新增夜晚开场和天亮结束的系统语音阶段。
- 新增针对旧版角色数量、状态机暂停、异步回调失效等场景的自动化测试。

### 修改

- 狼人上限由 3 调整为 2；村民上限由 5 调整为 3；守夜人上限为 2；其他角色上限为 1。
- 夜间行动顺序调整为魔形女、狼人、爪牙、守夜人、预言家、强盗、捣蛋鬼、酒鬼、失眠者。
- 角色选择页从“角色种类数量”改为统计“身份牌张数”。
- 只有身份牌数量严格正确时才能进入流程确认页。
- `defaultDuration` 由无效字段改为实际参与时长计算：角色值优先，否则使用全局 `actionDuration`。
- 主持流程由 V1.0 的 `running / closing / waiting / ready` 改为显式 phase 状态机。
- 开场主持词播放完成前不再启动角色行动倒计时。
- 上一步、下一步、暂停、继续和重播语音均适配新的 phase 和异步失效机制。
- `speech.ts` 增强了取消、暂停、恢复、中文声音选择及缺失 `onend` 时的保险超时处理。
- 页面切换时统一回到顶部，避免从长角色列表进入确认页后保留旧滚动位置。

### 删除

- 删除“天黑”作为普通角色阶段使用行动倒计时的旧逻辑。
- 删除 V1.0 角色库中狼人 3 张、村民 5 张的旧上限。
- 删除旧的 `running / closing / waiting / ready` 主持 phase 定义与相关分支。
- 删除 `FinishedPage` 再次播放天亮语音的逻辑，避免天亮提示重复播放。
- 删除角色选择页“已选择 X 个角色”的旧统计文案。

## 修改文件

- `package.json`：版本号更新为 1.1.0，保留 test、lint、build 命令。
- `package-lock.json`：同步项目版本和依赖锁定信息。
- `README.md`：更新版本名称及玩家人数/牌数使用说明。
- `src/types/game.ts`：补充角色 ID、特殊规则、音效预留字段及角色时长类型。
- `src/config/roles.ts`：集中维护完整角色库、数量上限、夜间顺序和主持词。
- `src/config/settings.ts`：新增玩家人数存储 key。
- `src/utils/gameSetup.ts`：玩家人数清洗、角色数量裁剪、牌数统计与强校验。
- `src/utils/generateNightFlow.ts`：根据配置生成夜间流程，并实现角色时长优先级。
- `src/hooks/hostFlowMachine.ts`：纯 reducer 状态机及异步事件校验。
- `src/hooks/useHostFlow.ts`：状态机副作用、TTS、倒计时、过渡及控制按钮逻辑。
- `src/hooks/useLocalStorage.ts`：支持读取时传入 normalize/migrate 函数。
- `src/services/speech.ts`：统一 TTS、取消、暂停、恢复和保险超时。
- `src/App.tsx`：管理玩家人数、配置校验、流程页面和页面切换。
- `src/pages/RoleSelectionPage.tsx`：玩家人数控件及身份牌强校验状态。
- `src/pages/FlowConfirmPage.tsx`：显示新的完整夜间顺序。
- `src/pages/HostPage.tsx`：显示显式 phase，区分角色倒计时与系统提示阶段。
- `src/pages/FinishedPage.tsx`：移除重复的天亮 TTS。
- `src/components/RoleIcon.tsx`：新增魔形女和守夜人图标映射。
- `src/styles/index.css`：补充玩家人数与校验状态样式，不改变既有视觉主题。
- `src/hooks/hostFlowMachine.test.ts`：状态机测试。
- `src/utils/gameSetup.test.ts`：人数、牌数及旧数据兼容测试。
- `src/utils/generateNightFlow.test.ts`：角色库、上限、顺序和流程生成测试。

## 角色系统

角色配置集中存放在 `src/config/roles.ts`。页面组件不包含角色规则判断。

| 夜间顺序 | 角色 | 英文 | maxCount | 夜间唤醒 |
|---:|---|---|---:|---|
| 10 | 魔形女 | Doppelgänger | 1 | 是 |
| 20 | 狼人 | Werewolf | 2 | 是 |
| 30 | 爪牙 | Minion | 1 | 是 |
| 40 | 守夜人 | Mason | 2 | 是 |
| 50 | 预言家 | Seer | 1 | 是 |
| 60 | 强盗 | Robber | 1 | 是 |
| 70 | 捣蛋鬼 | Troublemaker | 1 | 是 |
| 80 | 酒鬼 | Drunk | 1 | 是 |
| 90 | 失眠者 | Insomniac | 1 | 是 |
| — | 村民 | Villager | 3 | 否 |
| — | 猎人 | Hunter | 1 | 否 |
| — | 皮匠 | Tanner | 1 | 否 |

`generateNightFlow()` 只选择 `wakesAtNight === true` 且本局数量大于 0 的角色，并按 `nightOrder` 升序排列。村民、猎人和皮匠不会生成夜间角色阶段。

### 魔形女特殊逻辑

- 魔形女配置包含 `specialBehavior: 'FOLLOW_COPIED_ROLE_CALL'`，不会在页面组件中使用 `role.id === 'doppelganger'` 编写规则分支。
- 魔形女开场词要求玩家查看另一名玩家身份，并根据复制结果自行处理：
  - 复制预言家、强盗、捣蛋鬼、酒鬼：在魔形女阶段立即执行对应行动。
  - 复制狼人、爪牙、守夜人：在对应角色稍后被唤醒时一同行动。
  - 复制失眠者：在失眠者被唤醒时查看自己的身份牌。
  - 复制村民、猎人、皮匠：夜间不行动。
- 狼人、爪牙、守夜人、失眠者的角色开场词中，均加入“复制该角色的魔形女”条件提醒。
- 网页不会要求魔形女公开选择复制结果；主持器无法知道真实复制身份，执行正确性依赖玩家自行判断。

## 玩家人数与身份牌校验

- 玩家人数范围：3–10。
- 默认玩家人数：6。
- 玩家人数以数字形式保存到 `one-night-host.player-count.v1`。
- 中央身份牌固定为 3 张，常量为 `CENTER_CARD_COUNT = 3`。
- 已选身份牌数通过所有角色数量求和得到，统计的是牌张数，不是角色种类数。
- 合法条件：`selectedCards === playerCount + 3`。
- 数量不足时显示还需选择的张数；数量过多时显示需要移除的张数。
- `isValid` 为 `false` 时，“生成夜晚流程”按钮禁用；`App.tsx` 进入确认页和主持页时还会再次检查，避免只依赖按钮状态。

## 主持状态机

状态机位于 `src/hooks/hostFlowMachine.ts`，副作用位于 `src/hooks/useHostFlow.ts`。

完整 phase：

1. `NIGHT_INTRO_SPEECH`
   - 播放“所有人，请闭上眼睛。天黑了。”
   - 没有角色行动倒计时。
   - 语音完成后进入 `TRANSITION`。
2. `ROLE_INTRO_SOUND`
   - 为未来角色音效预留。
   - V1.1 没有音效，未暂停时立即派发 `INTRO_SOUND_FINISHED`，进入 `ROLE_INTRO_SPEECH`。
3. `ROLE_INTRO_SPEECH`
   - 播放当前角色开场主持词。
   - `remaining` 保持完整行动时长，不启动 interval。
   - 语音 Promise 完成且 token 有效后进入 `ROLE_ACTION`。
4. `ROLE_ACTION`
   - 每 1000ms 派发一次 `TICK`。
   - `remaining` 从角色行动时长递减至 0。
   - 到 0 后进入 `ROLE_OUTRO_SPEECH`。
5. `ROLE_OUTRO_SPEECH`
   - 播放角色结束主持词。
   - 完整播放后进入 `TRANSITION`。
6. `TRANSITION`
   - 自动进入下一阶段开启时，等待 800ms 后进入下一流程步骤。
   - 自动进入下一阶段关闭时，保持在此 phase，等待手动点击下一步。
7. `DAWN_SPEECH`
   - 播放“天亮了，请所有玩家睁开眼睛。”
   - 没有角色行动倒计时。
   - 播放完成后进入 `COMPLETE`。
8. `COMPLETE`
   - 调用页面完成回调并显示结束页。

典型角色链路：

```text
ROLE_INTRO_SOUND
→ ROLE_INTRO_SPEECH
→ ROLE_ACTION
→ ROLE_OUTRO_SPEECH
→ TRANSITION
→ 下一角色 ROLE_INTRO_SOUND
```

## 倒计时

- 角色阶段进入时先将 `remaining` 初始化为该角色的有效行动时长。
- `ROLE_INTRO_SOUND` 和 `ROLE_INTRO_SPEECH` 不创建 interval，因此主持开场词播放期间倒计时不会减少。
- 只有 `phase === 'ROLE_ACTION'` 且未暂停时才创建 1 秒 interval。
- `remaining` 变为 0 的同一个 reducer 事件会把 phase 切换为 `ROLE_OUTRO_SPEECH`。
- 天黑和天亮的 `duration` 均为 0，页面显示系统阶段标记而不是角色倒计时。
- 时长优先级为 `role.defaultDuration ?? settings.actionDuration`。当前基础角色均使用 `null`，因此使用全局设置；以后可按角色覆盖。

## 暂停 / 继续

- `ROLE_INTRO_SOUND`：暂停时不跳过该阶段；恢复后进入开场语音。
- `ROLE_INTRO_SPEECH`：调用 `speechSynthesis.pause()`；如果 Promise 在暂停期间完成，只记录 `pendingCompletion`，不推进 phase；恢复后才进入 ACTION。
- `ROLE_ACTION`：暂停后 interval 被清理，`TICK` 在 reducer 中也会被忽略；恢复后以当前 `remaining` 重新计时。
- `ROLE_OUTRO_SPEECH`：暂停 TTS；完成回调只记录，不进入过渡；恢复后再推进。
- `TRANSITION`：暂停后 timeout 被清理；竞态中已到达的切换事件保存为 `pendingTransition`，恢复后才进入目标步骤。
- `NIGHT_INTRO_SPEECH` / `DAWN_SPEECH`：与其他语音阶段相同，暂停 TTS，并在恢复后处理待完成事件。
- `speech.ts` 同时冻结保险 fallback timer 的剩余时长，避免浏览器暂停 TTS 时保险计时仍继续消耗。

## 上一步 / 下一步

手动导航统一经过 `navigateTo()`：

1. 增加 `speechAttemptRef`，使当前及更早 TTS Promise 失效。
2. 调用 `cancelSpeech()` 清空浏览器语音队列。
3. 派发 `NAVIGATE`，进入目标步骤并增加 reducer 的 `runId`。
4. 目标为角色时从 `ROLE_INTRO_SOUND` 开始，并重新初始化角色行动时间。
5. React effect 清理旧 interval/timeout；即使旧回调处于竞态中，action 携带的旧 `runId` 也会被 reducer 忽略。

因此旧狼人语音、旧倒计时或旧过渡 timeout 不能在已经切换到预言家后继续改变新阶段状态。

## 重播语音

- `ROLE_INTRO_SPEECH`：取消当前播报并重播开场词；新播报完成后才进入 ACTION。
- `ROLE_ACTION`：重播最近的开场词，但不改变角色 index、phase 或 `remaining`，倒计时继续运行。
- `ROLE_OUTRO_SPEECH`：重播结束词；新播报完成后进入 TRANSITION。
- `TRANSITION`：重播刚结束角色的结束词，不改变角色 index。
- `NIGHT_INTRO_SPEECH` / `DAWN_SPEECH`：重播当前系统提示词，完成后按原流程推进。
- 每次重播增加 `speechAttemptRef`，被取消的旧 Promise 无权推进状态。

## localStorage

当前共使用 3 个 key：

### `one-night-host.settings.v1`

```ts
{
  speechRate: 0.8 | 1 | 1.2
  actionDuration: 5 | 8 | 10 | 15
  autoNext: boolean
  vibration: boolean
}
```

默认值为语速 1.0、行动时间 10 秒、自动下一阶段开启、震动开启。

### `one-night-host.roles.v1`

```ts
Partial<Record<RoleId, number>>
```

保存每种角色所选身份牌数量。读取时通过 `sanitizeRoleSelection()`：

- 仅保留当前角色库中存在的 ID。
- 非数字、非有限值和负数转换为 0。
- 数量向下取整。
- 超过新版 `maxCount` 的旧值安全裁剪，例如狼人 3 → 2、村民 5 → 3。
- 魔形女、守夜人等 V1.1 新角色在旧数据中自动补为 0。

### `one-night-host.player-count.v1`

```ts
number
```

- 合法范围 3–10。
- V1.0 没有此 key 时使用默认值 6。
- 旧值或异常值通过 `sanitizePlayerCount()` 四舍五入并裁剪到合法范围；非数字使用默认值。

应用页面、当前 phase、剩余时间和流程 index 不写入 `localStorage`，刷新后从首页重新开始，但设置、玩家人数及身份牌选择保留。

## 自动化测试

最终验收环境：2026-08-28，项目版本 1.1.0。

| 检查项 | 结果 | 说明 |
|---|---|---|
| `npm run test` | PASS | 3 个测试文件、20 项测试全部通过 |
| `npm run lint` | PASS | ESLint 无错误、无警告输出 |
| `npm run build` | PASS | TypeScript project build 与 Vite production build 通过 |
| 12 种基础角色 | PASS | 同时校验总牌数 16 |
| 角色数量上限 | PASS | 狼人 2、守夜人 2、村民 3，其余 1 |
| 夜间顺序 | PASS | 9 个夜间角色顺序完全匹配基础版配置 |
| 玩家人数 + 3 张牌 | PASS | 6+9 通过；6+8、6+10 均不通过 |
| intro 未结束倒计时不减少 | PASS | ROLE_INTRO_SPEECH 收到 TICK 后仍保持 10 |
| ACTION 倒计时 | PASS | 仅 ACTION 接受 TICK，10 → 9 → … → 0 |
| OUTRO | PASS | ACTION 到 0 后才进入 ROLE_OUTRO_SPEECH |
| TRANSITION | PASS | OUTRO 完成后进入，过渡完成后才进入下一角色 |
| 暂停 | PASS | ACTION、语音阶段及 TRANSITION 均不会在暂停时推进 |
| 继续 | PASS | 从当前剩余时间或 pending completion/transition 恢复 |
| 上一步 | PASS | 返回目标角色并创建新 runId |
| 下一步 | PASS | 进入目标角色并创建新 runId |
| stale callback | PASS | 上一步/下一步后，旧 runId 的语音回调不改变新状态 |
| localStorage 旧数据兼容 | PASS | 旧角色数量被裁剪，新角色补 0，玩家人数缺失安全回退 |

此外已使用 390×844 手机竖屏真实渲染检查全部交付截图页面，未发现页面横向溢出；主持页控制按钮完整位于首屏内。

## 已知问题

1. Web Speech API 的中文音色、停顿、语速表现和 `pause/resume` 细节取决于浏览器与操作系统；不同设备听感不完全一致。
2. 手机锁屏、切换到后台或系统节电时，浏览器可能暂停 TTS 和 JavaScript timer。线下主持时应保持页面在前台并避免锁屏。
3. 主持器无法知道魔形女实际查看到的身份，因此无法自动选择复制分支或验证玩家是否执行正确；当前采用条件主持词让玩家自行处理。
4. 当“自动进入下一阶段”开启时，在 `TRANSITION` 阶段点击重播结束词不会延长既有 800ms 过渡计时；可能在重播结束前进入下一角色并取消该次重播。
5. `ROLE_INTRO_SOUND` 和 `soundEffect` 只是结构预留，V1.1 没有真实角色音效，也没有 AudioManager。
6. 自动化测试重点覆盖纯状态机、角色配置和校验函数；真实 Web Speech 行为仍需在目标手机浏览器上进行设备验收。
