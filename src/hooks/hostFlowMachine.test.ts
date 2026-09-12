import { describe, expect, it } from 'vitest'
import type { NightStep } from '../types/game'
import {
  createInitialHostFlowState,
  hostFlowReducer,
  type HostFlowState,
} from './hostFlowMachine'

const darkness: NightStep = {
  id: 'darkness',
  kind: 'darkness',
  name: '天黑',
  introText: '天黑了',
  outroText: '',
  duration: 0,
}

const werewolf: NightStep = {
  id: 'werewolf',
  kind: 'role',
  roleId: 'werewolf',
  name: '狼人',
  introText: '狼人睁眼',
  outroText: '狼人闭眼',
  duration: 10,
}

const seer: NightStep = {
  id: 'seer',
  kind: 'role',
  roleId: 'seer',
  name: '预言家',
  introText: '预言家睁眼',
  outroText: '预言家闭眼',
  duration: 10,
}

const dawn: NightStep = {
  id: 'dawn',
  kind: 'dawn',
  name: '天亮',
  introText: '天亮了',
  outroText: '',
  duration: 0,
}

const stages = [darkness, werewolf, seer, dawn]

function enterRole(index = 1): HostFlowState {
  let state = createInitialHostFlowState(stages)
  state = hostFlowReducer(state, {
    type: 'NAVIGATE',
    targetIndex: index,
    targetStep: stages[index],
  })
  state = hostFlowReducer(state, {
    type: 'INTRO_SOUND_FINISHED',
    runId: state.runId,
  })
  return state
}

describe('主持流程状态机', () => {
  it('角色音效完成前保持 ROLE_INTRO_SOUND，完成后才进入主持词', () => {
    let state = createInitialHostFlowState(stages)
    state = hostFlowReducer(state, {
      type: 'NAVIGATE',
      targetIndex: 1,
      targetStep: werewolf,
    })
    expect(state.phase).toBe('ROLE_INTRO_SOUND')
    expect(state.remaining).toBe(10)

    state = hostFlowReducer(state, {
      type: 'INTRO_SOUND_FINISHED',
      runId: state.runId,
    })
    expect(state.phase).toBe('ROLE_INTRO_SPEECH')
  })

  it('intro 主持词未完成时倒计时保持 10，完成后才开始递减', () => {
    let state = enterRole()
    expect(state.phase).toBe('ROLE_INTRO_SPEECH')

    for (let second = 0; second < 3; second += 1) {
      state = hostFlowReducer(state, { type: 'TICK', runId: state.runId })
    }
    expect(state.remaining).toBe(10)

    state = hostFlowReducer(state, {
      type: 'SPEECH_FINISHED',
      runId: state.runId,
    })
    expect(state.phase).toBe('ROLE_ACTION')
    state = hostFlowReducer(state, { type: 'TICK', runId: state.runId })
    expect(state.remaining).toBe(9)
  })

  it('ACTION 到 0 后才进入 OUTRO_SPEECH', () => {
    let state = enterRole()
    state = hostFlowReducer(state, {
      type: 'SPEECH_FINISHED',
      runId: state.runId,
    })

    for (let second = 0; second < 9; second += 1) {
      state = hostFlowReducer(state, { type: 'TICK', runId: state.runId })
    }
    expect(state.phase).toBe('ROLE_ACTION')
    expect(state.remaining).toBe(1)

    state = hostFlowReducer(state, { type: 'TICK', runId: state.runId })
    expect(state.phase).toBe('ROLE_OUTRO_SPEECH')
    expect(state.remaining).toBe(0)
  })

  it('OUTRO 完成后进入 TRANSITION，TRANSITION 完成后才进入下一角色', () => {
    let state = enterRole()
    state = { ...state, phase: 'ROLE_OUTRO_SPEECH', remaining: 0 }
    state = hostFlowReducer(state, {
      type: 'SPEECH_FINISHED',
      runId: state.runId,
    })
    expect(state.phase).toBe('TRANSITION')
    expect(state.stageIndex).toBe(1)

    state = hostFlowReducer(state, {
      type: 'TRANSITION_FINISHED',
      runId: state.runId,
      targetIndex: 2,
      targetStep: seer,
    })
    expect(state.phase).toBe('ROLE_INTRO_SOUND')
    expect(state.stageIndex).toBe(2)
    expect(state.remaining).toBe(10)
  })

  it('点击下一步后旧语音 callback 不能改变新角色状态', () => {
    let state = enterRole()
    const oldRunId = state.runId
    state = hostFlowReducer(state, {
      type: 'NAVIGATE',
      targetIndex: 2,
      targetStep: seer,
    })
    const afterNext = state

    state = hostFlowReducer(state, {
      type: 'SPEECH_FINISHED',
      runId: oldRunId,
    })
    expect(state).toEqual(afterNext)
  })

  it('点击上一步后旧语音 callback 不能改变目标角色状态', () => {
    let state = enterRole(2)
    const oldRunId = state.runId
    state = hostFlowReducer(state, {
      type: 'NAVIGATE',
      targetIndex: 1,
      targetStep: werewolf,
    })
    const afterPrevious = state

    state = hostFlowReducer(state, {
      type: 'SPEECH_FINISHED',
      runId: oldRunId,
    })
    expect(state).toEqual(afterPrevious)
  })

  it('下一角色不会受到旧角色音效 callback 干扰', () => {
    let state = createInitialHostFlowState(stages)
    state = hostFlowReducer(state, {
      type: 'NAVIGATE',
      targetIndex: 1,
      targetStep: werewolf,
    })
    const oldRunId = state.runId
    state = hostFlowReducer(state, {
      type: 'NAVIGATE',
      targetIndex: 2,
      targetStep: seer,
    })
    const afterNext = state

    state = hostFlowReducer(state, {
      type: 'INTRO_SOUND_FINISHED',
      runId: oldRunId,
    })
    expect(state).toEqual(afterNext)
  })

  it('暂停 ACTION 后倒计时停止，继续后恢复', () => {
    let state = enterRole()
    state = hostFlowReducer(state, {
      type: 'SPEECH_FINISHED',
      runId: state.runId,
    })
    state = hostFlowReducer(state, { type: 'PAUSE' })
    state = hostFlowReducer(state, { type: 'TICK', runId: state.runId })
    expect(state.remaining).toBe(10)

    state = hostFlowReducer(state, { type: 'RESUME' })
    state = hostFlowReducer(state, { type: 'TICK', runId: state.runId })
    expect(state.remaining).toBe(9)
  })

  it('暂停语音阶段时完成回调只记录结果，继续后才推进', () => {
    let state = enterRole()
    state = hostFlowReducer(state, { type: 'PAUSE' })
    state = hostFlowReducer(state, {
      type: 'SPEECH_FINISHED',
      runId: state.runId,
    })
    expect(state.phase).toBe('ROLE_INTRO_SPEECH')
    expect(state.pendingCompletion).toBe(true)

    state = hostFlowReducer(state, { type: 'RESUME' })
    expect(state.phase).toBe('ROLE_ACTION')
    expect(state.remaining).toBe(10)
  })

  it('暂停 TRANSITION 时不会进入下一角色，继续后才切换', () => {
    let state = enterRole()
    state = { ...state, phase: 'TRANSITION' }
    state = hostFlowReducer(state, { type: 'PAUSE' })
    state = hostFlowReducer(state, {
      type: 'TRANSITION_FINISHED',
      runId: state.runId,
      targetIndex: 2,
      targetStep: seer,
    })
    expect(state.phase).toBe('TRANSITION')
    expect(state.stageIndex).toBe(1)

    state = hostFlowReducer(state, { type: 'RESUME' })
    expect(state.phase).toBe('ROLE_INTRO_SOUND')
    expect(state.stageIndex).toBe(2)
  })

  it('天黑和天亮都是无行动倒计时的系统语音阶段', () => {
    let state = createInitialHostFlowState(stages)
    expect(state.phase).toBe('NIGHT_INTRO_SPEECH')
    expect(state.remaining).toBe(0)
    state = hostFlowReducer(state, {
      type: 'NAVIGATE',
      targetIndex: 3,
      targetStep: dawn,
    })
    expect(state.phase).toBe('DAWN_SPEECH')
    expect(state.remaining).toBe(0)
  })

  it.each([
    ['group', 'werewolf-group', '狼人共同阶段'],
    ['conditional', 'doppelganger-revealer-check', '揭密魔形女'],
  ] as const)('%s 扩展步骤复用既有主持状态机', (kind, id, name) => {
    const expansionStep: NightStep = {
      id,
      kind,
      name,
      introText: `${name}开始`,
      outroText: `${name}结束`,
      duration: 4,
    }
    let state = createInitialHostFlowState([expansionStep, dawn])
    expect(state).toMatchObject({
      phase: 'ROLE_INTRO_SOUND',
      stageIndex: 0,
      remaining: 4,
    })

    state = hostFlowReducer(state, {
      type: 'INTRO_SOUND_FINISHED',
      runId: state.runId,
    })
    state = hostFlowReducer(state, {
      type: 'SPEECH_FINISHED',
      runId: state.runId,
    })
    expect(state.phase).toBe('ROLE_ACTION')

    state = hostFlowReducer(state, { type: 'PAUSE' })
    state = hostFlowReducer(state, { type: 'TICK', runId: state.runId })
    expect(state.remaining).toBe(4)
    state = hostFlowReducer(state, { type: 'RESUME' })
    state = hostFlowReducer(state, { type: 'TICK', runId: state.runId })
    expect(state.remaining).toBe(3)

    const staleRunId = state.runId
    state = hostFlowReducer(state, {
      type: 'NAVIGATE',
      targetIndex: 1,
      targetStep: dawn,
    })
    const navigated = state
    state = hostFlowReducer(state, {
      type: 'SPEECH_FINISHED',
      runId: staleRunId,
    })
    expect(state).toEqual(navigated)
    expect(state.phase).toBe('DAWN_SPEECH')
  })

  it('天亮主持完成后进入 COMPLETE', () => {
    let state = createInitialHostFlowState(stages)
    state = hostFlowReducer(state, {
      type: 'NAVIGATE',
      targetIndex: 3,
      targetStep: dawn,
    })
    state = hostFlowReducer(state, {
      type: 'SPEECH_FINISHED',
      runId: state.runId,
    })
    expect(state.phase).toBe('COMPLETE')
  })
})
