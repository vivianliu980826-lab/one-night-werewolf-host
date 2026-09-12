import type { NightStep } from '../types/game'
import { isTimedNightStep } from '../utils/nightStep'

export type HostPhase =
  | 'NIGHT_INTRO_SPEECH'
  | 'ROLE_INTRO_SOUND'
  | 'ROLE_INTRO_SPEECH'
  | 'ROLE_ACTION'
  | 'ROLE_OUTRO_SPEECH'
  | 'TRANSITION'
  | 'DAWN_SPEECH'
  | 'COMPLETE'

export interface HostFlowState {
  phase: HostPhase
  stageIndex: number
  remaining: number
  isPaused: boolean
  pendingCompletion: boolean
  pendingTransition?: {
    targetIndex: number
    targetStep?: NightStep
  }
  runId: number
}

export type HostFlowAction =
  | { type: 'INTRO_SOUND_FINISHED'; runId: number }
  | { type: 'SPEECH_FINISHED'; runId: number }
  | { type: 'TICK'; runId: number }
  | {
      type: 'TRANSITION_FINISHED'
      runId: number
      targetIndex: number
      targetStep?: NightStep
    }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'NAVIGATE'; targetIndex: number; targetStep?: NightStep }

function phaseForStep(step?: NightStep): HostPhase {
  if (!step) return 'COMPLETE'
  if (step.kind === 'darkness') return 'NIGHT_INTRO_SPEECH'
  if (step.kind === 'dawn') return 'DAWN_SPEECH'
  return 'ROLE_INTRO_SOUND'
}

function enterStep(
  state: HostFlowState,
  targetIndex: number,
  step?: NightStep,
): HostFlowState {
  return {
    phase: phaseForStep(step),
    stageIndex: targetIndex,
    remaining: isTimedNightStep(step) ? step?.duration ?? 0 : 0,
    isPaused: false,
    pendingCompletion: false,
    pendingTransition: undefined,
    runId: state.runId + 1,
  }
}

function completeSpeechPhase(state: HostFlowState): HostFlowState {
  switch (state.phase) {
    case 'NIGHT_INTRO_SPEECH':
    case 'ROLE_OUTRO_SPEECH':
      return { ...state, phase: 'TRANSITION', pendingCompletion: false }
    case 'ROLE_INTRO_SPEECH':
      return { ...state, phase: 'ROLE_ACTION', pendingCompletion: false }
    case 'DAWN_SPEECH':
      return { ...state, phase: 'COMPLETE', pendingCompletion: false }
    default:
      return state
  }
}

export function createInitialHostFlowState(stages: NightStep[]): HostFlowState {
  const first = stages[0]
  return {
    phase: phaseForStep(first),
    stageIndex: 0,
    remaining: isTimedNightStep(first) ? first?.duration ?? 0 : 0,
    isPaused: false,
    pendingCompletion: false,
    pendingTransition: undefined,
    runId: 0,
  }
}

export function hostFlowReducer(
  state: HostFlowState,
  action: HostFlowAction,
): HostFlowState {
  switch (action.type) {
    case 'INTRO_SOUND_FINISHED':
      if (action.runId !== state.runId || state.phase !== 'ROLE_INTRO_SOUND') {
        return state
      }
      if (state.isPaused) return { ...state, pendingCompletion: true }
      return { ...state, phase: 'ROLE_INTRO_SPEECH' }

    case 'SPEECH_FINISHED':
      if (action.runId !== state.runId) return state
      if (state.isPaused) return { ...state, pendingCompletion: true }
      return completeSpeechPhase(state)

    case 'TICK':
      if (
        action.runId !== state.runId ||
        state.phase !== 'ROLE_ACTION' ||
        state.isPaused
      ) {
        return state
      }
      if (state.remaining <= 1) {
        return { ...state, remaining: 0, phase: 'ROLE_OUTRO_SPEECH' }
      }
      return { ...state, remaining: state.remaining - 1 }

    case 'TRANSITION_FINISHED':
      if (action.runId !== state.runId || state.phase !== 'TRANSITION') {
        return state
      }
      if (state.isPaused) {
        return {
          ...state,
          pendingTransition: {
            targetIndex: action.targetIndex,
            targetStep: action.targetStep,
          },
        }
      }
      return enterStep(state, action.targetIndex, action.targetStep)

    case 'PAUSE':
      if (state.phase === 'COMPLETE' || state.isPaused) return state
      return { ...state, isPaused: true }

    case 'RESUME': {
      if (!state.isPaused) return state
      const resumed = { ...state, isPaused: false }
      if (state.pendingTransition) {
        return enterStep(
          resumed,
          state.pendingTransition.targetIndex,
          state.pendingTransition.targetStep,
        )
      }
      if (!state.pendingCompletion) return resumed

      if (state.phase === 'ROLE_INTRO_SOUND') {
        return {
          ...resumed,
          phase: 'ROLE_INTRO_SPEECH',
          pendingCompletion: false,
        }
      }

      return completeSpeechPhase(resumed)
    }

    case 'NAVIGATE':
      return enterStep(state, action.targetIndex, action.targetStep)
  }
}
