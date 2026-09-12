import { useMemo, useState } from 'react'
import {
  DEFAULT_SETTINGS,
  normalizeSettings,
  STORAGE_KEYS,
} from './config/settings'
import { useLocalStorage } from './hooks/useLocalStorage'
import { FinishedPage } from './pages/FinishedPage'
import { FlowConfirmPage } from './pages/FlowConfirmPage'
import { HomePage } from './pages/HomePage'
import { HostPage } from './pages/HostPage'
import { RoleSelectionPage } from './pages/RoleSelectionPage'
import { SettingsPage } from './pages/SettingsPage'
import { audioManager } from './services/audioManager'
import type { AppScreen, HostSettings, RoleSelection } from './types/game'
import {
  DEFAULT_PLAYER_COUNT,
  sanitizePlayerCount,
  sanitizeRoleSelection,
  validateGameSetup,
} from './utils/gameSetup'
import { generateNightFlow } from './utils/generateNightFlow'

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('home')
  const [selection, setSelection] = useLocalStorage<RoleSelection>(
    STORAGE_KEYS.roles,
    {},
    sanitizeRoleSelection,
  )
  const [playerCount, setPlayerCount] = useLocalStorage<number>(
    STORAGE_KEYS.playerCount,
    DEFAULT_PLAYER_COUNT,
    sanitizePlayerCount,
  )
  const [settings, setSettings] = useLocalStorage<HostSettings>(
    STORAGE_KEYS.settings,
    DEFAULT_SETTINGS,
    normalizeSettings,
  )

  const flow = useMemo(
    () => generateNightFlow(selection, settings.actionDuration),
    [selection, settings.actionDuration],
  )
  const setup = useMemo(
    () => validateGameSetup(selection, playerCount),
    [playerCount, selection],
  )

  const goTo = (next: AppScreen) => {
    audioManager.stopAll()
    window.scrollTo({ top: 0 })
    setScreen(next)
  }

  switch (screen) {
    case 'roles':
      return (
        <RoleSelectionPage
          selection={selection}
          playerCount={playerCount}
          validation={setup}
          onSelectionChange={setSelection}
          onPlayerCountChange={setPlayerCount}
          onBack={() => goTo('home')}
          onConfirm={() => {
            if (setup.isValid) goTo('confirm')
          }}
        />
      )
    case 'confirm':
      return (
        <FlowConfirmPage
          flow={flow}
          selection={selection}
          onBack={() => goTo('roles')}
          onStart={() => {
            if (setup.isValid) {
              // 保持在用户点击事件内解锁并启动移动端音频。
              audioManager.unlockAndStartNight(settings)
              window.scrollTo({ top: 0 })
              setScreen('hosting')
            } else goTo('roles')
          }}
        />
      )
    case 'hosting':
      return (
        <HostPage
          stages={flow}
          settings={settings}
          onExit={() => goTo('confirm')}
          onComplete={() => setScreen('finished')}
        />
      )
    case 'finished':
      return (
        <FinishedPage
          selection={selection}
          onRestart={() => goTo('confirm')}
          onHome={() => goTo('home')}
        />
      )
    case 'settings':
      return (
        <SettingsPage
          settings={settings}
          onChange={setSettings}
          onBack={() => goTo('home')}
        />
      )
    default:
      return (
        <HomePage
          onStart={() => goTo('roles')}
          onSettings={() => goTo('settings')}
        />
      )
  }
}
