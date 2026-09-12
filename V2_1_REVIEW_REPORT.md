# V2.1.0 外部代码审查报告

## 本次版本

- 版本号：`2.1.0`
- 版本名称：**V2.1.0 正式破晓主持音频**
- 技术栈：React 18、TypeScript、Vite、Vitest、ESLint
- 修改范围：在冻结的 V2.0.1 规则结构上，把第二批破晓主持 MP3 接入现有 `AudioManager` 与 host audio mapping。
- 冻结内容：角色规则、23 个角色配置、NightStep 顺序、哨兵护盾规则、阿尔法狼额外中央牌规则、神器规则、主持 phase 状态机、UI 风格、BGM 和角色音效开关均未改变。

## 音频文件核对

- 基础版正式主持音频：29 条，全部保留。
- 第二批破晓正式主持音频：28 条，全部存在。
- `public/audio/host/` 当前合计：57 条 MP3。
- 所有文件均被系统识别为 MPEG Layer III 音频。
- 收到的 `paranormal-investigator-outro..mp3` 文件名多了一个句点，已仅重命名为配置要求的 `paranormal-investigator-outro.mp3`；音频内容未修改。
- 未生成、覆盖或重新编码任何 MP3。

## 修改文件

| 文件 | 用途 |
|---|---|
| `public/audio/host/paranormal-investigator-outro.mp3` | 修正第二批音频原文件名的双句点；内容不变。 |
| `src/types/game.ts` | 将 28 个破晓主持音频稳定 ID 加入 `HostAudioId`。 |
| `src/config/hostAudio.ts` | 新增 28 条定义、9 个破晓角色映射、魔形女条件映射，以及护盾/额外中央牌 segment 组合能力。 |
| `src/config/nightSteps.ts` | 只配置各既有 NightStep 应使用的音频 segment 队列；未改变 order、condition、duration 或规则文本。 |
| `src/config/hostAudio.test.ts` | 验证 29 条基础映射零回归、28 条新映射、9 个角色、护盾/中央牌/贪睡狼/魔形女组合。 |
| `src/services/audioManager.test.ts` | 验证多段 MP3 的 ended 顺序、暂停恢复、整组重播、跳转清理、ducking 和逐段 fallback。 |
| `src/utils/daybreakNightFlow.test.ts` | 将 V2.0.1 动态 TTS 预期更新为正式 segment 组合，同时保留规则断言。 |
| `package.json`、`package-lock.json` | 版本号更新为 `2.1.0`。 |
| `README.md` | 更新版本与 57 条正式主持音频说明。 |
| `V2_1_REVIEW_REPORT.md` | 本报告。 |

`src/services/audioManager.ts`、`src/services/hostVoiceAudio.ts` 和主持状态机无需修改：V2.0.1 的播放器已经能够安全顺序执行 `HostAudioId[]`，本次直接复用。

## 新增 MP3 映射

### 9 个普通破晓角色

| 角色 | INTRO | OUTRO |
|---|---|---|
| 哨兵 | `sentinel-intro` | `sentinel-outro` |
| 阿尔法狼 | `alpha-wolf-intro` | `alpha-wolf-outro` |
| 狼先知 | `mystic-wolf-intro` | `mystic-wolf-outro` |
| 见习预言家 | `apprentice-seer-intro` | `apprentice-seer-outro` |
| 灵异侦探 | `paranormal-investigator-intro` | `paranormal-investigator-outro` |
| 女巫 | `witch-intro` | `witch-outro` |
| 村庄白痴 | `village-idiot-intro` | `village-idiot-outro` |
| 揭密者 | `revealer-intro` | `revealer-outro` |
| 监护人 | `curator-intro` | `curator-outro` |

### 可复用规则与狼人 segment

- `shield-rule`
- `werewolf-dream-open`
- `dream-wolf-thumb`
- `werewolf-group-confirm`
- `werewolf-lone-dream`
- `extra-center-wolf-option`
- `werewolf-dream-outro`

### 魔形女扩展 segment

- `doppelganger-immediate-daybreak`
- `doppelganger-revealer-intro`
- `doppelganger-curator-intro`

## Segment audio 架构

`NightStep.introHostAudio` 与 `outroHostAudio` 继续使用稳定的 `HostAudioId[]`，即本项目的音频 segment 队列。例如：

```ts
[
  'seer-intro',
  'shield-rule',
  'extra-center-wolf-option',
]
```

`AudioManager.playSpeech()` 的既有执行方式为：

```text
锁定同一个 foreground attempt
→ cancel 旧 TTS / 主持 MP3 / 角色音效
→ BGM 保持 DUCKED
→ 播放 segment 1，等待真实 ended
→ 播放 segment 2，等待真实 ended
→ ……
→ 全部 segment 完成后 resolve ROLE_INTRO_SPEECH
→ 状态机进入 ROLE_ACTION
```

单个 segment 返回 `error` 时，只对该段调用 `HOST_AUDIO[id].fallbackText` 的 Web Speech API，然后继续下一段。返回 `stopped` 或 attempt token 已失效时立即退出旧队列。

没有建立第二套播放器、音频队列或主持状态机。

## Shield 组合

存在哨兵时，只有会查看、移动身份牌或放置神器的步骤追加 `shield-rule`。角色原正式 INTRO 先播放，护盾规则随后播放。

典型组合：

```text
魔形女：doppelganger-intro → shield-rule
预言家：seer-intro → shield-rule
狼先知：mystic-wolf-intro → shield-rule
强盗：robber-intro → shield-rule
女巫：witch-intro → shield-rule
捣蛋鬼：troublemaker-intro → shield-rule
村庄白痴：village-idiot-intro → shield-rule
失眠者：insomniac-intro → shield-rule
揭密者：revealer-intro → shield-rule
监护人：curator-intro → shield-rule
```

哨兵本身、狼人确认、爪牙、守夜人、见习预言家等不受该限制的阶段不会重复播放 `shield-rule`。

V2.0.1 的页面动态文字仍明确写出“没有护盾”；正式语音使用“正常角色提示 + 通用护盾规则”表达同一限制。

## Center Werewolf 组合

本局包含阿尔法狼时，需要提示可选择额外中央狼人牌的正式角色，在原 INTRO 后追加 `extra-center-wolf-option`：

```text
预言家：seer-intro → extra-center-wolf-option
见习预言家：apprentice-seer-intro → extra-center-wolf-option
女巫：witch-intro → extra-center-wolf-option
酒鬼：drunk-intro → extra-center-wolf-option
```

同时存在哨兵时顺序固定为：

```text
角色 INTRO → shield-rule → extra-center-wolf-option
```

魔形女 Daybreak 立即行动阶段在阿尔法狼局使用：

```text
doppelganger-immediate-daybreak → extra-center-wolf-option
```

未创建 `seer-alpha`、`witch-alpha` 等组合文件。

## Dream Wolf 组合

选择贪睡狼时，狼人共同阶段 INTRO 使用：

```text
werewolf-dream-open
→ dream-wolf-thumb
→ werewolf-group-confirm
→ werewolf-lone-dream
```

同时有阿尔法狼时追加：

```text
→ extra-center-wolf-option
```

OUTRO 使用：

```text
werewolf-dream-outro
```

四段或五段全部真实结束后才进入 `ROLE_ACTION`。segment 之间不恢复 BGM 音量，也不重新开始 BGM。

没有贪睡狼时继续使用基础版狼人映射：

```text
werewolf-intro 或 werewolf-intro-doppelganger
→ werewolf-lone
→ werewolf-outro
```

如有阿尔法狼，只在 INTRO 尾部追加 `extra-center-wolf-option`；基础版狼人文件本身未修改。

## Doppelgänger 组合

- 基础版立即行动：`doppelganger-immediate`。
- 存在任一破晓角色：只播放一次 `doppelganger-immediate-daybreak`，不再叠加基础版同义提示。
- 破晓立即行动且存在阿尔法狼：`doppelganger-immediate-daybreak → extra-center-wolf-option`。
- 魔形女 + 哨兵：`doppelganger-intro → shield-rule`，不再整句 fallback TTS。
- 魔形女 + 揭密者：`doppelganger-revealer-intro`，OUTRO 复用 `doppelganger-close`。
- 魔形女 + 监护人：`doppelganger-curator-intro`，OUTRO 复用 `doppelganger-close`。
- 上述揭密者、监护人条件步骤同时受护盾影响时，在 INTRO 后追加 `shield-rule`。
- 魔形女爪牙、失眠者、狼人/守夜人跟随等 V2.0.1 既有规则与 NightStep 位置不变。

## 暂停、重播与跳转

- 暂停：`HostVoiceAudioPlayer.pause()` 只暂停当前共享 HTMLAudioElement，保留 `currentTime` 与当前 segment index；状态机不推进。
- 继续：在同一 segment 的原位置继续；不会重放 segment 1。
- 重播：`useHostFlow.replay()` 将当前 phase 的完整 `introHostAudio` / `outroHostAudio` 数组重新交给 `playSpeech()`，因此从第一段重播整组，角色 index 和 ACTION 倒计时不变。
- 上一步/下一步：`cancelForeground()` 停止当前主持 MP3、TTS、角色音效和等待；递增 attempt token。新 NightStep 从自己的第一段开始。
- stale callback：旧 `ended`、Promise 或 timer 同时受 AudioManager attempt token 和 host flow `runId` 拦截，不能推进新步骤。
- BGM：整组主持期间持续 `BGM_DUCKED`；最后一段结束并进入 ACTION 后才切换为 `BGM_ACTION_MASKING`。

## TTS fallback 场景

预生成模式下，当前既有基础版与破晓 NightStep 都已有正式音频或可复用 segment 组合。Web Speech API 继续作为以下安全回退：

1. 任一 MP3 文件缺失或媒体 `error` / `abort`。
2. 浏览器不支持编码、解码失败或 `play()` Promise 被拒绝。
3. 将来出现尚未配置 `introHostAudio` / `outroHostAudio` 的动态步骤。
4. 用户在设置中主动选择“系统 TTS”模式时，完整主持绕过 MP3。

单段 MP3 失败只回退该段，不会放弃队列中的其他正式 MP3。TTS 本身不可用或报错时安全 resolve，流程仍可继续。

## 基础版 29 条 MP3 零回归

PASS。自动化测试保留完整 29 个稳定 ID 和基础版 golden flow 映射断言：

- 天黑、天亮映射不变。
- 魔形女基础开场、立即行动、爪牙条件和失眠者条件映射不变。
- 无贪睡狼时狼人继续使用原 INTRO、魔形女变体、孤狼与 OUTRO。
- 爪牙、守夜人、预言家、强盗、捣蛋鬼、酒鬼、失眠者映射不变。
- 29 个文件未删除、覆盖、重命名或重新生成。

## 自动化测试结果

最终结果：12 个测试文件、150 项测试全部 PASS。

| 检查项 | 结果 | 说明 |
|---|---|---|
| 9 个破晓角色 intro/outro | PASS | 18 个角色音频映射正确。 |
| Shield 第二 segment | PASS | 仅受影响步骤追加。 |
| Alpha center 追加 segment | PASS | Seer / Apprentice / Witch / Drunk 等组合正确。 |
| Seer + Sentinel + Alpha | PASS | `seer-intro → shield-rule → extra-center-wolf-option`。 |
| Doppelgänger + Sentinel | PASS | `doppelganger-intro → shield-rule`。 |
| Dream Wolf 四段 INTRO | PASS | 严格顺序映射。 |
| Dream Wolf + Alpha | PASS | 第五段为 extra center。 |
| Dream Wolf OUTRO | PASS | 使用专用正式 MP3。 |
| Doppelgänger Revealer | PASS | 正式 INTRO + 复用 close。 |
| Doppelgänger Curator | PASS | 正式 INTRO + 复用 close。 |
| 全 segment 完成前不 resolve | PASS | ended 前 ACTION 不启动。 |
| pause / resume 当前 segment | PASS | 不重建音频、不回到 segment 1。 |
| replay | PASS | 从 segment 1 重播完整队列。 |
| next / previous 清理 | PASS | 旧队列不会继续第二段。 |
| stale callback | PASS | attempt token + runId 双重防护。 |
| BGM 持续 ducked | PASS | segment 之间不改变音量状态。 |
| 缺失或失败 MP3 fallback | PASS | 同段 TTS 后继续。 |
| MP3 + TTS 混合队列 | PASS | 单段失败不影响后续 MP3。 |
| 基础版 29 条 MP3 | PASS | ID、路径和 golden flow 零回归。 |
| V2.0.1 规则 / wake order | PASS | 未修改。 |
| `npm run test` 对应测试 | PASS | Vitest：12 files / 150 tests。 |
| `npm run lint` 对应检查 | PASS | ESLint 无错误。 |
| TypeScript | PASS | `tsc -b` 无类型错误。 |
| `npm run build` 对应构建 | PASS | TypeScript + Vite production build。 |

### 浏览器冒烟检查

- 390×844 Chromium：PASS，`scrollWidth = 390`、主持页 `scrollHeight = 844`，控制栏完整位于首屏。
- 复杂阵容实际流程仍为“天黑 → 哨兵 → 魔形女 → 魔形女行动 → 狼人 → 阿尔法狼 → …… → 监护人 → 监护魔形女 → 天亮”，未改变 V2.0.1 顺序。
- 从 Vite 服务实际请求 `sentinel-intro`、`paranormal-investigator-outro`、`shield-rule`、`werewolf-dream-open`、`doppelganger-curator-intro` 均返回成功且包含有效文件内容。
- 页面控制台无 error。

说明：当前受控终端没有独立 `npm` 可执行入口，因此使用项目锁定的本地依赖直接执行与三个 npm scripts 完全相同的 Vitest、ESLint、TypeScript 和 Vite 命令。

## 已知问题

1. 第二批文件为 192 kbps / 44.1 kHz，基础版多数文件为 320 kbps / 48 kHz；浏览器可正常连续播放，但本版本按要求没有重新编码或统一响度，仍建议在真实手机上听测段落衔接与主观音量。
2. 自动化测试可以验证媒体队列、`ended`、暂停恢复、fallback 和 stale callback，但不能替代 iOS Safari / Android Chrome 对 57 条真实音频逐条听测。
3. 主持器仍无法感知实体护盾位置、魔形女复制结果和牌面操作；音频组合只根据选入角色生成，玩家需按桌面实际状态执行条件规则。
4. 角色登场音效仍未制作，`ROLE_INTRO_SOUND` 与 `soundEffect` 入口保持安全跳过。
5. MP3 失败时的 Web Speech 音色和节奏仍取决于设备系统声线；这是保留的安全 fallback，不使用收费 API。
