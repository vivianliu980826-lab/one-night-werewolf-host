import { useMemo, useState } from 'react'
import { AppShell } from '../components/AppShell'
import { SegmentedControl } from '../components/SegmentedControl'
import { Toggle } from '../components/Toggle'
import { BACKGROUND_MUSIC } from '../config/audio'
import { ROLES } from '../config/roles'
import { useSpeechVoices } from '../hooks/useSpeechVoices'
import { audioManager } from '../services/audioManager'
import type { HostSettings } from '../types/game'

interface SettingsPageProps {
  settings: HostSettings
  onChange: (settings: HostSettings) => void
  onBack: () => void
}

export function SettingsPage({ settings, onChange, onBack }: SettingsPageProps) {
  const voices = useSpeechVoices()
  const roleSounds = useMemo(
    () => ROLES.filter((role) => role.soundEffect),
    [],
  )
  const [previewRoleId, setPreviewRoleId] = useState<string>(
    roleSounds[0]?.id ?? '',
  )
  const [isBgmPreviewing, setIsBgmPreviewing] = useState(false)
  const selectedVoiceAvailable = voices.some(
    (voice) => voice.id === settings.selectedVoice,
  )
  const previewRole = roleSounds.find((role) => role.id === previewRoleId)

  return (
    <AppShell title="主持设置" onBack={onBack}>
      <main className="content-page settings-page">
        <header className="page-heading">
          <p className="eyebrow">MODERATOR SETUP</p>
          <h1>调整主持节奏</h1>
          <p>所有设置会自动保存在当前浏览器中。</p>
        </header>

        <section className="settings-list">
          <div className="setting-row setting-row--stacked">
            <div>
              <h2>主持语音模式</h2>
              <p>正式语音失败时会自动使用系统语音继续主持。</p>
            </div>
            <SegmentedControl
              label="主持语音模式"
              value={settings.hostVoiceMode}
              options={[
                { value: 'prerecorded', label: '推荐 · 正式语音' },
                { value: 'tts', label: '系统 · TTS' },
              ]}
              onChange={(hostVoiceMode) =>
                onChange({ ...settings, hostVoiceMode })
              }
            />
          </div>

          <div className="setting-row setting-row--stacked">
            <div>
              <h2>主持语音音量</h2>
              <p>只调整预生成主持 MP3，不影响系统语音。</p>
            </div>
            <label className="setting-range">
              <span>主持语音音量</span>
              <input
                type="range"
                min="0"
                max="100"
                step="1"
                value={settings.hostVoiceVolume}
                onChange={(event) =>
                  onChange({
                    ...settings,
                    hostVoiceVolume: Number(event.target.value),
                  })
                }
              />
              <strong>{settings.hostVoiceVolume}%</strong>
            </label>
          </div>

          <div className="setting-row setting-row--stacked">
            <div>
              <h2>主持语速</h2>
              <p>只对“系统 · TTS”模式和 fallback 生效。</p>
            </div>
            <SegmentedControl
              label="主持语速"
              value={settings.speechRate}
              options={[
                { value: 0.9, label: '0.9' },
                { value: 1, label: '1.0' },
                { value: 1.1, label: '1.1' },
                { value: 1.2, label: '1.2' },
                { value: 1.3, label: '1.3' },
                { value: 1.4, label: '1.4' },
              ]}
              onChange={(speechRate) => onChange({ ...settings, speechRate })}
            />
          </div>

          <div className="setting-row setting-row--stacked">
            <div>
              <h2>主持声线</h2>
              <p>只对系统语音生效，优先显示设备提供的中文声线。</p>
            </div>
            <div className="setting-field-group">
              <label className="setting-select">
                <span>选择声线</span>
                <select
                  value={
                    settings.selectedVoice && selectedVoiceAvailable
                      ? settings.selectedVoice
                      : ''
                  }
                  onChange={(event) =>
                    onChange({
                      ...settings,
                      selectedVoice: event.target.value || null,
                    })
                  }
                >
                  <option value="">系统自动选择</option>
                  {voices.map((voice) => (
                    <option key={voice.id} value={voice.id}>
                      {voice.name} · {voice.lang}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="setting-preview"
                onClick={() =>
                  void audioManager.previewSpeech(
                    '天黑请闭眼。今晚，会是谁在说谎？',
                    settings,
                  )
                }
              >
                试听主持声线
              </button>
            </div>
          </div>

          <div className="setting-row setting-row--stacked">
            <div>
              <h2>主持音调</h2>
              <p>只对系统语音生效，不影响正式主持 MP3。</p>
            </div>
            <SegmentedControl
              label="主持音调"
              value={settings.speechPitch}
              options={[
                { value: 0.8, label: '0.8' },
                { value: 0.9, label: '0.9' },
                { value: 1, label: '1.0' },
                { value: 1.1, label: '1.1' },
              ]}
              onChange={(speechPitch) =>
                onChange({ ...settings, speechPitch })
              }
            />
          </div>

          <div className="setting-row setting-row--stacked">
            <div>
              <h2>角色默认行动时间</h2>
              <p>没有独立时长的夜间阶段使用此倒计时。</p>
            </div>
            <SegmentedControl
              label="角色默认行动时间"
              value={settings.actionDuration}
              options={[
                { value: 5, label: '5 秒' },
                { value: 8, label: '8 秒' },
                { value: 10, label: '10 秒' },
                { value: 15, label: '15 秒' },
              ]}
              onChange={(actionDuration) => onChange({ ...settings, actionDuration })}
            />
          </div>

          <div className="setting-row">
            <div>
              <h2>自动进入下一阶段</h2>
              <p>关闭后，每阶段完成时等待手动点击。</p>
            </div>
            <Toggle
              label="自动进入下一阶段"
              checked={settings.autoNext}
              onChange={(autoNext) => onChange({ ...settings, autoNext })}
            />
          </div>

          <div className="setting-row">
            <div>
              <h2>背景音乐</h2>
              <p>主持开始后循环播放，并在讲话时自动降低音量。</p>
            </div>
            <Toggle
              label="背景音乐"
              checked={settings.bgmEnabled}
              onChange={(bgmEnabled) => onChange({ ...settings, bgmEnabled })}
            />
          </div>

          <div className="setting-row setting-row--stacked">
            <div>
              <h2>背景音乐设置</h2>
              <p>行动阶段会自动提高音量，用于遮盖拿牌和换牌声。</p>
            </div>
            <div className="setting-field-group">
              <label className="setting-select">
                <span>背景音乐选择</span>
                <select
                  value={settings.selectedBgm}
                  onChange={(event) => {
                    audioManager.stopBackgroundMusicPreview()
                    setIsBgmPreviewing(false)
                    onChange({ ...settings, selectedBgm: event.target.value })
                  }}
                >
                  {BACKGROUND_MUSIC.map((track) => (
                    <option key={track.id} value={track.id}>
                      {track.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="setting-range">
                <span>背景音乐音量</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={settings.bgmVolume}
                  onChange={(event) =>
                    onChange({
                      ...settings,
                      bgmVolume: Number(event.target.value),
                    })
                  }
                />
                <strong>{settings.bgmVolume}%</strong>
              </label>
              <button
                type="button"
                className="setting-preview"
                onClick={() => {
                  if (isBgmPreviewing) {
                    audioManager.stopBackgroundMusicPreview()
                    setIsBgmPreviewing(false)
                    return
                  }

                  void audioManager
                    .previewBackgroundMusic(settings)
                    .then(setIsBgmPreviewing)
                }}
              >
                {isBgmPreviewing ? '停止试听' : '试听背景音乐'}
              </button>
            </div>
          </div>

          <div className="setting-row">
            <div>
              <h2>角色音效</h2>
              <p>在角色开场主持词之前播放配置的登场音效。</p>
            </div>
            <Toggle
              label="角色音效"
              checked={settings.roleSoundEnabled}
              onChange={(roleSoundEnabled) =>
                onChange({ ...settings, roleSoundEnabled })
              }
            />
          </div>

          <div className="setting-row setting-row--stacked">
            <div>
              <h2>角色音效设置</h2>
              <p>试听会自动停止上一段音效或主持语音。</p>
            </div>
            <div className="setting-field-group">
              <label className="setting-range">
                <span>角色音效音量</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="1"
                  value={settings.roleSoundVolume}
                  onChange={(event) =>
                    onChange({
                      ...settings,
                      roleSoundVolume: Number(event.target.value),
                    })
                  }
                />
                <strong>{settings.roleSoundVolume}%</strong>
              </label>
              <label className="setting-select">
                <span>试听角色</span>
                <select
                  value={previewRoleId}
                  onChange={(event) => setPreviewRoleId(event.target.value)}
                >
                  {roleSounds.map((role) => (
                    <option key={role.id} value={role.id}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="setting-preview"
                disabled={!previewRole?.soundEffect}
                onClick={() =>
                  void audioManager.previewRoleSound(
                    previewRole?.soundEffect ?? null,
                    settings,
                  )
                }
              >
                试听角色音效
              </button>
            </div>
          </div>

          <div className="setting-row">
            <div>
              <h2>震动提示</h2>
              <p>支持的手机会在阶段切换时轻微震动。</p>
            </div>
            <Toggle
              label="震动提示"
              checked={settings.vibration}
              onChange={(vibration) => onChange({ ...settings, vibration })}
            />
          </div>
        </section>
      </main>
    </AppShell>
  )
}
