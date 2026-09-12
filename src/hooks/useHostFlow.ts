import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react'
import { HOST_TRANSITION_DURATION_MS } from '../config/hosting'
import type { HostSettings, NightStep } from '../types/game'
import { audioManager } from '../services/audioManager'
import { isTimedNightStep } from '../utils/nightStep'
import {
  createInitialHostFlowState,
  hostFlowReducer,
} from './hostFlowMachine'

interface UseHostFlowOptions {
  stages: NightStep[]
  settings: HostSettings
  onComplete: () => void
}

export function useHostFlow({ stages, settings, onComplete }: UseHostFlowOptions) {
  const [state, dispatch] = useReducer(
    hostFlowReducer,
    stages,
    createInitialHostFlowState,
  )
  const audioAttemptRef = useRef(0)
  const completedRunRef = useRef<number | null>(null)
  const stateRef = useRef(state)
  const [activeSpeechSegment, setActiveSpeechSegment] = useState('')
  stateRef.current = state

  const stage = stages[state.stageIndex]

  const vibrate = useCallback(
    (pattern: number | number[]) => {
      if (settings.vibration && 'vibrate' in navigator) {
        navigator.vibrate(pattern)
      }
    },
    [settings.vibration],
  )

  const invalidateForegroundAudio = useCallback(() => {
    audioAttemptRef.current += 1
    audioManager.cancelForeground()
  }, [])

  const navigateTo = useCallback(
    (targetIndex: number) => {
      invalidateForegroundAudio()
      if (targetIndex < 0) return
      // 手动切换会离开暂停态，确保 AudioManager 与新状态同步恢复。
      if (stateRef.current.isPaused) audioManager.resumeAll()

      dispatch({
        type: 'NAVIGATE',
        targetIndex,
        targetStep: stages[targetIndex],
      })
    },
    [invalidateForegroundAudio, stages],
  )

  useEffect(() => {
    audioManager.configure(settings)
  }, [settings])

  useEffect(() => {
    audioManager.syncPhase(state.phase)
  }, [state.phase])

  useEffect(() => {
    if (state.phase !== 'ROLE_INTRO_SOUND' || !stage) return
    const runId = state.runId
    const attemptId = ++audioAttemptRef.current

    void audioManager.playRoleIntro(stage.soundEffect).then(() => {
      if (
        runId !== stateRef.current.runId ||
        attemptId !== audioAttemptRef.current
      ) {
        return
      }
      dispatch({ type: 'INTRO_SOUND_FINISHED', runId })
    })

    return () => audioManager.cancelForeground()
  }, [stage, state.phase, state.runId])

  useEffect(() => {
    const speechPhase =
      state.phase === 'NIGHT_INTRO_SPEECH' ||
      state.phase === 'ROLE_INTRO_SPEECH' ||
      state.phase === 'ROLE_OUTRO_SPEECH' ||
      state.phase === 'DAWN_SPEECH'

    if (!speechPhase || !stage) return

    const text =
      state.phase === 'ROLE_OUTRO_SPEECH' ? stage.outroText : stage.introText
    const hostAudio =
      state.phase === 'ROLE_OUTRO_SPEECH'
        ? stage.outroHostAudio
        : stage.introHostAudio
    const runId = state.runId
    const attemptId = ++audioAttemptRef.current

    if (state.phase === 'ROLE_OUTRO_SPEECH') vibrate([70, 50, 70])

    const introSegments =
      state.phase === 'ROLE_INTRO_SPEECH' ? stage.introSegments : undefined

    void audioManager
      .playSpeech(text, hostAudio, introSegments, (segment) => {
        if (
          runId === stateRef.current.runId &&
          attemptId === audioAttemptRef.current
        ) {
          setActiveSpeechSegment(segment)
        }
      })
      .then(() => {
        if (
          runId !== stateRef.current.runId ||
          attemptId !== audioAttemptRef.current
        ) {
          return
        }
        dispatch({ type: 'SPEECH_FINISHED', runId })
      })

    return () => audioManager.cancelForeground()
  }, [stage, state.phase, state.runId, vibrate])

  useEffect(() => {
    if (state.phase !== 'ROLE_ACTION' || state.isPaused) return
    const runId = state.runId
    const timer = window.setInterval(() => {
      dispatch({ type: 'TICK', runId })
    }, 1000)

    return () => window.clearInterval(timer)
  }, [state.isPaused, state.phase, state.runId])

  useEffect(() => {
    if (
      state.phase !== 'TRANSITION' ||
      state.isPaused ||
      !settings.autoNext
    ) {
      return
    }

    const runId = state.runId
    const timer = window.setTimeout(() => {
      dispatch({
        type: 'TRANSITION_FINISHED',
        runId,
        targetIndex: state.stageIndex + 1,
        targetStep: stages[state.stageIndex + 1],
      })
    }, HOST_TRANSITION_DURATION_MS)

    return () => window.clearTimeout(timer)
  }, [
    settings.autoNext,
    stages,
    state.isPaused,
    state.phase,
    state.runId,
    state.stageIndex,
  ])

  useEffect(() => {
    if (state.phase !== 'COMPLETE' || completedRunRef.current === state.runId) {
      return
    }
    completedRunRef.current = state.runId
    vibrate([100, 80, 140])
    onComplete()
  }, [onComplete, state.phase, state.runId, vibrate])

  useEffect(() => {
    if (isTimedNightStep(stage)) vibrate(35)
  }, [stage, state.runId, vibrate])

  useEffect(() => {
    const handleVisibilityChange = () => {
      const current = stateRef.current
      if (document.hidden && !current.isPaused && current.phase !== 'COMPLETE') {
        audioManager.pauseAll()
        dispatch({ type: 'PAUSE' })
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () =>
      document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [])

  useEffect(
    () => () => {
      audioAttemptRef.current += 1
      audioManager.stopNight()
    },
    [],
  )

  const togglePause = useCallback(() => {
    const current = stateRef.current
    if (current.phase === 'COMPLETE') return

    if (current.isPaused) {
      audioManager.resumeAll()
      dispatch({ type: 'RESUME' })
    } else {
      audioManager.pauseAll()
      dispatch({ type: 'PAUSE' })
    }
  }, [])

  const replay = useCallback(() => {
    const current = stateRef.current
    const currentStage = stages[current.stageIndex]
    if (!currentStage || current.phase === 'COMPLETE') return
    // 角色音效阶段尚未播报主持词，避免手动重播造成音效与 TTS 重叠。
    if (current.phase === 'ROLE_INTRO_SOUND') return

    const replayOutro =
      current.phase === 'ROLE_OUTRO_SPEECH' ||
      current.phase === 'TRANSITION'
    const text = replayOutro ? currentStage.outroText : currentStage.introText
    const hostAudio = replayOutro
      ? currentStage.outroHostAudio
      : currentStage.introHostAudio
    if (!text) return

    const shouldAdvance =
      current.phase === 'NIGHT_INTRO_SPEECH' ||
      current.phase === 'ROLE_INTRO_SPEECH' ||
      current.phase === 'ROLE_OUTRO_SPEECH' ||
      current.phase === 'DAWN_SPEECH'
    const runId = current.runId
    const attemptId = ++audioAttemptRef.current
    const introSegments = replayOutro
      ? undefined
      : currentStage.introSegments

    void audioManager
      .playSpeech(text, hostAudio, introSegments, (segment) => {
        if (
          runId === stateRef.current.runId &&
          attemptId === audioAttemptRef.current
        ) {
          setActiveSpeechSegment(segment)
        }
      })
      .then(() => {
        if (
          runId !== stateRef.current.runId ||
          attemptId !== audioAttemptRef.current ||
          !shouldAdvance
        ) {
          return
        }
        dispatch({ type: 'SPEECH_FINISHED', runId })
      })

    if (current.isPaused) window.setTimeout(() => audioManager.pauseAll(), 0)
  }, [stages])

  const lastPrompt = useMemo(() => {
    if (!stage) return ''
    if (
      state.phase === 'ROLE_OUTRO_SPEECH' ||
      state.phase === 'TRANSITION'
    ) {
      return stage.outroText || stage.introText
    }
    if (
      state.phase === 'ROLE_INTRO_SPEECH' &&
      stage.introSegments?.length &&
      activeSpeechSegment
    ) {
      return activeSpeechSegment
    }
    return stage.introText
  }, [activeSpeechSegment, stage, state.phase])

  return {
    stage,
    index: state.stageIndex,
    remaining: state.remaining,
    phase: state.phase,
    isPaused: state.isPaused,
    lastPrompt,
    previous: () => navigateTo(state.stageIndex - 1),
    next: () => navigateTo(state.stageIndex + 1),
    togglePause,
    replay,
  }
}
