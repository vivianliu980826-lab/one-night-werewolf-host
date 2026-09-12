# 一夜狼人杀线下语音主持器 · 外部代码审查报告

报告日期：2026-08-28  
冻结版本：1.0.0

## 项目概况

### 技术栈

- React 18
- TypeScript 5.6
- Vite 6
- 原生 CSS（Mobile First 响应式布局）
- Lucide React 图标
- 浏览器原生 Web Speech API：`window.speechSynthesis`
- 浏览器原生 Vibration API：`navigator.vibrate`（可用时）
- localStorage 本地持久化
- Vitest 单元测试
- ESLint 代码检查

项目是纯前端单页应用，不包含后端、数据库、账号系统、多人联网或收费 API。

### 当前版本

`package.json` 中版本为 `1.0.0`。本报告对应第一版功能冻结状态。

### 已实现的功能

- 首页和主持设置入口
- 10 种预置身份的卡片式选择
- 狼人、村民等可重复角色的数量调整
- 根据已选角色生成夜晚行动顺序
- 自动跳过未选择角色和无需夜间行动的角色
- 夜间阶段中文语音主持
- 每阶段倒计时
- 暂停、继续、上一步、下一步、重播当前主持语音
- 自动或手动进入下一阶段
- 天亮结束提示和讨论入口
- 重新开始同一套配置或返回首页
- 选角与主持设置的 localStorage 持久化
- 手机优先并兼容桌面浏览器的响应式布局

## 项目文件结构

```text
.
├── public/
│   └── .gitkeep                  # Vite 静态资源目录占位
├── src/
│   ├── components/
│   │   ├── AppShell.tsx          # 页面外壳和顶部返回栏
│   │   ├── Button.tsx            # 通用按钮
│   │   ├── MoonMark.tsx          # 月相视觉标记
│   │   ├── RoleCard.tsx          # 角色选择卡及数量控制
│   │   ├── RoleIcon.tsx          # 角色图标映射
│   │   ├── SegmentedControl.tsx  # 分段选项控件
│   │   └── Toggle.tsx            # 开关控件
│   ├── config/
│   │   ├── roles.ts              # 角色、顺序、主持词和数量上限配置
│   │   └── settings.ts           # 默认设置及 localStorage key
│   ├── hooks/
│   │   ├── useHostFlow.ts        # 主持流程状态机、倒计时和阶段导航
│   │   └── useLocalStorage.ts     # 通用 localStorage React Hook
│   ├── pages/
│   │   ├── HomePage.tsx
│   │   ├── RoleSelectionPage.tsx
│   │   ├── FlowConfirmPage.tsx
│   │   ├── HostPage.tsx
│   │   ├── FinishedPage.tsx
│   │   └── SettingsPage.tsx
│   ├── services/
│   │   └── speech.ts             # 统一 TTS 服务及冲突处理
│   ├── styles/
│   │   └── index.css             # 全局主题和响应式样式
│   ├── types/
│   │   └── game.ts               # 角色、流程、设置和页面类型
│   ├── utils/
│   │   ├── generateNightFlow.ts  # 夜晚流程生成函数
│   │   └── generateNightFlow.test.ts
│   ├── App.tsx                   # 顶层页面状态和数据组合
│   └── main.tsx                  # React 入口
├── eslint.config.js
├── index.html
├── package.json
├── package-lock.json
├── README.md
├── REVIEW_REPORT.md
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
└── vite.config.ts
```

## 游戏流程

顶层页面状态由 `App.tsx` 中的 `screen` 控制，类型为 `AppScreen`：

```text
home
  ├── settings → home
  └── roles → confirm → hosting → finished
                 ↑          │          ├── confirm（重新开始）
                 └──────────┘          └── home（返回首页）
                  退出主持
```

1. **角色选择**：`RoleSelectionPage` 修改 `RoleSelection`。每个角色保存数量，数量为 0 表示未选择。
2. **流程确认**：`generateNightFlow()` 读取角色配置，仅保留 `wakesAtNight === true` 且数量大于 0 的角色，按 `nightOrder` 升序排列；前后补入“天黑”和“天亮”。
3. **夜晚主持**：`App.tsx` 从完整流程中移除 `dawn`，将剩余阶段交给 `HostPage` 和 `useHostFlow`。进入阶段后播放开场词并开始倒计时；倒计时结束后播放结束词，再根据设置自动切换或等待手动下一步。
4. **天亮**：最后一个主持阶段完成后触发 `onComplete`，切换到 `FinishedPage`。结束页播放“天亮了，请所有玩家睁开眼睛。”并提供重新开始或返回首页。

## 角色系统

### 角色数据存放位置

所有角色数据集中在 `src/config/roles.ts` 的 `ROLES` 数组中，类型定义位于 `src/types/game.ts` 的 `RoleDefinition`。

每个角色包含：

- `id`
- `name`
- `icon`
- `nightOrder`
- `wakesAtNight`
- `defaultDuration`
- `introText`
- `outroText`
- `maxCount`

### 夜间顺序如何定义

需要夜间行动的角色使用数字型 `nightOrder`。数值越小越早行动。目前使用 10、20、30……70，为后续插入新角色留出间隔。`generateNightFlow()` 会按该字段升序排序。

### 如何判断角色是否需要夜间行动

`wakesAtNight` 是直接判断依据：

- `true`：选中后生成夜间阶段。
- `false`：可以被计入本局角色总数，但不会生成夜间阶段。

无需夜间行动的角色同时使用 `nightOrder: null`。

### 多张相同角色如何处理

选角数据使用 `Partial<Record<RoleId, number>>` 保存数量。角色配置中的 `maxCount` 限制 UI 可选上限。

- 狼人上限 3 张。
- 村民上限 5 张。
- 其他当前角色上限 1 张。

相同角色不会生成多个重复阶段，而是合并为一个共同唤醒阶段。例如 2 名狼人只生成一个“狼人”阶段，并在流程确认页显示“2 名”。

### 当前包含的角色

- 狼人
- 爪牙
- 预言家
- 强盗
- 捣蛋鬼
- 酒鬼
- 失眠者
- 猎人
- 皮匠
- 村民

其中猎人、皮匠、村民不需要夜间唤醒。

## 主持系统

### TTS 如何实现

`src/services/speech.ts` 提供统一的 `speak(text, rate)` 函数：

- 使用 `window.speechSynthesis` 和 `SpeechSynthesisUtterance`。
- 优先选择语言精确为 `zh-CN` 的声音，其次选择任意 `zh` 声音。
- 每次新播报前调用 `speechSynthesis.cancel()`，避免语音重叠。
- 统一处理 `onend` 与 `onerror`。
- 当浏览器没有 Web Speech API 或文本为空时直接完成 Promise，页面流程仍可继续。
- 为未触发 `onend/onerror` 的浏览器增加 3～12 秒安全超时，避免流程永久卡在收尾状态。
- 提供 `cancelSpeech()`、`pauseSpeech()`、`resumeSpeech()`。

### 倒计时如何实现

`useHostFlow` 保存 `remaining`，在 `phase === 'running'` 且未暂停时通过 1 秒 `setInterval` 递减。减到 0 后：

1. 清理 interval。
2. 将阶段改为 `closing`。
3. 播放结束主持词。
4. 根据 `autoNext` 进入 `waiting` 或 `ready`。
5. 自动模式在 800ms 停顿后进入下一阶段。

### 暂停 / 继续逻辑

暂停状态由独立的 `isPaused` 保存：

- 暂停时 interval effect 不运行，并调用 `speechSynthesis.pause()`。
- 继续时调用 `speechSynthesis.resume()`，恢复倒计时。
- 自动切换的 800ms 等待计时器同样受暂停状态控制。
- 如果结束语在暂停期间被安全超时判定为完成，只记录 `closingFinishedRef`，不会在暂停状态下切换；恢复后再继续。

### 上一步 / 下一步逻辑

`navigateTo(target)` 是统一阶段导航入口：

- 增加 `runIdRef` 和 `speechAttemptRef`，让旧的异步语音回调失效。
- 取消当前语音。
- 更新阶段 `index`。
- 导航后重新初始化倒计时、阶段状态和开场词。
- 超出最后一个阶段时调用 `onComplete()` 进入结束页。
- 第一个阶段的“上一步”按钮在 UI 中禁用。

### 重播语音逻辑

`lastPrompt` 保存当前最后一次应展示和重播的主持词：

- 行动阶段重播当前开场词，不重置阶段 index 或倒计时。
- 收尾阶段重播结束词。
- 自动切换等待阶段点击重播时重新进入 `closing`，确保结束词完整播放后再切换。
- 暂停时重播会立即再次暂停新语音，倒计时仍保持暂停。

## 状态管理

项目未引入 Redux、Zustand 或 reducer，使用 React 内置状态和自定义 Hook。

### 顶层状态

`src/App.tsx`：

- `screen`：当前页面。
- `selection`：角色数量选择，通过 `useLocalStorage` 持久化。
- `settings`：主持设置，通过 `useLocalStorage` 持久化。
- `flow`：由 `selection` 和 `settings.actionDuration` 计算。
- `hostStages`：完整流程去除 `dawn` 后的主持阶段。

### 主持状态

`src/hooks/useHostFlow.ts`：

- `index`：当前阶段索引。
- `remaining`：当前倒计时秒数。
- `phase`：`running | closing | waiting | ready`。
- `isPaused`：是否暂停。
- `lastPrompt`：当前可重播主持词。
- 多个 ref 用于解决语音 Promise、暂停和手动导航之间的异步竞争。

## localStorage

key 定义位于 `src/config/settings.ts`。

### `one-night-host.settings.v1`

保存 `HostSettings`：

```json
{
  "speechRate": 1,
  "actionDuration": 10,
  "autoNext": true,
  "vibration": true
}
```

可选语速：`0.8 | 1.0 | 1.2`。  
可选行动时间：`5 | 8 | 10 | 15` 秒。

### `one-night-host.roles.v1`

保存 `RoleSelection`，结构为角色 id 到数量的映射，例如：

```json
{
  "werewolf": 2,
  "seer": 1,
  "villager": 3
}
```

当前页面、主持阶段、剩余时间和暂停状态不写入 localStorage。

## 已完成测试

测试日期：2026-08-28。构建和单元测试在本地工作区执行；交互项目使用 390×844 手机视口的真实浏览器渲染验证。

| 测试项 | 结果 | 说明 |
|---|---|---|
| npm install | **PASS** | 从干净 `node_modules` 状态安装成功，生成并使用 `package-lock.json`；npm audit 为 0 个漏洞。 |
| npm run build | **PASS** | `tsc -b && vite build` 成功；最终交付前再次执行。 |
| TypeScript | **PASS** | `tsc -b` 无类型错误。 |
| 角色选择 | **PASS** | 浏览器实测角色选择、取消选择和数量增减；底部总数实时更新。 |
| 玩家人数与身份数量校验 | **FAIL** | 第一版没有玩家人数输入，也没有校验“玩家人数 + 3 张中央牌 = 身份牌总数”。目前只校验至少选择 1 张角色，并通过 `maxCount` 限制单角色数量。 |
| 夜间顺序 | **PASS** | Vitest 验证按狼人→预言家→酒鬼排序；浏览器确认页结果一致。 |
| 跳过未选择角色 | **PASS** | Vitest 和浏览器均验证未选角色、村民等非夜间角色不会生成阶段。 |
| 倒计时 | **PASS** | 浏览器实测按秒递减并在 0 秒进入收尾。 |
| 暂停 | **PASS** | 暂停 2.1 秒期间倒计时数值保持不变，自动切换停止。 |
| 继续 | **PASS** | 继续后倒计时从暂停数值继续递减。 |
| 上一步 | **PASS** | 从预言家返回狼人成功，并重新初始化狼人阶段。 |
| 下一步 | **PASS** | 天黑→狼人→预言家手动切换成功；最后阶段下一步进入结束页。 |
| 重播主持语音 | **PASS** | 暂停状态下重播后等待 1.2 秒，倒计时未重置且阶段未变化。 |
| 游戏结束 | **PASS** | 完成最后阶段后进入“天亮了”页面，并触发天亮主持词。 |
| 重新开始 | **PASS** | 结束页“重新开始”返回流程确认页，保留当前选角。 |
| 手机端布局 | **PASS** | 390×844 下首页、选角、确认、主持、结束、设置页均可用；无横向页面溢出，主持按钮完整位于首屏。 |
| 页面刷新 | **PASS（有限）** | 刷新后应用正常加载，选角和设置保留；页面回到首页，进行中的主持阶段不会恢复。 |
| localStorage | **PASS** | 修改语速、行动时间和自动切换后，返回并重新进入设置页仍保持；刷新后选角与设置仍存在。 |

补充检查：`npm run test` 通过 2 个流程生成单元测试；`npm run lint` 通过；桌面 1440×900 和 1700×1000 无横向溢出。

## 已知问题

1. **缺少玩家人数与身份牌总数校验**：无法阻止不符合“一夜狼人杀玩家数 + 3 张中央牌”规则的配置。这是当前最明确的功能缺口。
2. **主持会话不持久化**：刷新、关闭页面或浏览器崩溃后，当前阶段、倒计时与暂停状态会丢失，应用回到首页。
3. **浏览器 TTS 差异**：语音音色、中文发音和可用 voice 由操作系统与浏览器决定；部分设备第一次调用 `getVoices()` 可能返回空数组，当前依靠 `utterance.lang = 'zh-CN'` 回退。
4. **后台计时限制**：倒计时使用 `setInterval`。手机锁屏或页面进入后台时，浏览器可能节流计时器，因此主持时应保持页面前台。
5. **震动兼容性有限**：iOS Safari 通常不支持 Vibration API；不支持时设置会被静默忽略。
6. **角色默认时间未真正按角色生效**：配置中保存了 `defaultDuration`，但正常设置值始终非 0，流程生成时会统一使用全局 `actionDuration`。角色级时间目前仅作为未来扩展数据存在。
7. **没有 URL 路由和浏览器返回键集成**：页面使用内存中的 `screen` 切换；浏览器后退不会按应用页面历史导航。
8. **自动化覆盖有限**：提交到项目的自动化测试只覆盖流程生成。暂停、语音、上下步和响应式布局目前有浏览器实测记录，但尚无仓库内 E2E 回归脚本。
9. **TTS 无法在自动化环境中验证真实可听音频**：浏览器测试验证了 API 调用后的状态流转和重播不重置流程，但实际音色、音量和发音仍需在目标 iPhone/安卓实体设备上人工试听。

## 下一阶段建议

- 增加玩家人数输入，以及“玩家人数 + 3 张中央牌”的强校验和清晰错误提示。
- 为进行中的主持状态设计可控的恢复机制，并明确刷新后继续或重新开始的选择。
- 为 `useHostFlow` 增加 fake timer 单元测试，覆盖暂停、恢复、收尾、安全超时和异步竞争。
- 增加 Playwright E2E 测试，固化完整用户路径和 390×844 无溢出断言。
- 增加中文 voice 加载监听、语音试听和可选 voice 列表。
- 明确角色级时长与全局默认时长的优先级，使 `defaultDuration` 真正参与配置。
- 在 iPhone Safari 和主流安卓 Chrome 实体设备上建立一轮音频、锁屏和震动兼容性验收。
- 在需要可分享链接或浏览器返回键时，再引入轻量路由；第一版无需提前增加。
