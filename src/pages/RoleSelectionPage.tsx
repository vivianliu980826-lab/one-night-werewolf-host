import { Minus, Plus, WandSparkles } from 'lucide-react'
import { AppShell } from '../components/AppShell'
import { Button } from '../components/Button'
import { RoleCard } from '../components/RoleCard'
import { ROLES } from '../config/roles'
import type { RoleId, RoleSelection } from '../types/game'
import type { GameSetupValidation } from '../utils/gameSetup'
import { MAX_PLAYERS, MIN_PLAYERS } from '../utils/gameSetup'

interface RoleSelectionPageProps {
  selection: RoleSelection
  playerCount: number
  validation: GameSetupValidation
  onSelectionChange: (selection: RoleSelection) => void
  onPlayerCountChange: (playerCount: number) => void
  onBack: () => void
  onConfirm: () => void
}

export function RoleSelectionPage({
  selection,
  playerCount,
  validation,
  onSelectionChange,
  onPlayerCountChange,
  onBack,
  onConfirm,
}: RoleSelectionPageProps) {
  const baseRoles = ROLES.filter((role) => role.edition === 'base')
  const daybreakRoles = ROLES.filter((role) => role.edition === 'daybreak')
  const updateCount = (roleId: RoleId, count: number) => {
    onSelectionChange({ ...selection, [roleId]: count })
  }

  return (
    <AppShell title="选择角色" onBack={onBack}>
      <main className="content-page role-selection-page">
        <header className="page-heading">
          <p className="eyebrow">SET THE NIGHT</p>
          <h1>今晚有哪些身份？</h1>
          <p>只需选择实体牌中实际使用的角色。未选角色会自动跳过。</p>
        </header>

        <section className="player-count" aria-labelledby="player-count-title">
          <div>
            <h2 id="player-count-title">本局玩家</h2>
            <p>支持 {MIN_PLAYERS}–{MAX_PLAYERS} 名玩家，另需 3 张中央牌。</p>
          </div>
          <div className="player-count__control" aria-label="本局玩家人数">
            <button
              type="button"
              onClick={() => onPlayerCountChange(playerCount - 1)}
              disabled={playerCount <= MIN_PLAYERS}
              aria-label="减少玩家人数"
            >
              <Minus size={18} aria-hidden="true" />
            </button>
            <strong aria-live="polite">{playerCount}</strong>
            <button
              type="button"
              onClick={() => onPlayerCountChange(playerCount + 1)}
              disabled={playerCount >= MAX_PLAYERS}
              aria-label="增加玩家人数"
            >
              <Plus size={18} aria-hidden="true" />
            </button>
          </div>
        </section>

        <section className="role-section" aria-labelledby="base-roles-title">
          <header className="role-section__header">
            <h2 id="base-roles-title">基础版</h2>
            <span>12 种 · 16 张</span>
          </header>

          <div className="role-grid">
            {baseRoles.map((role) => (
              <RoleCard
                key={role.id}
                role={role}
                count={selection[role.id] ?? 0}
                onChange={(count) => updateCount(role.id, count)}
              />
            ))}
          </div>
        </section>
        <section className="role-section" aria-labelledby="daybreak-roles-title">
          <header className="role-section__header">
            <h2 id="daybreak-roles-title">破晓扩展</h2>
            <span>11 种 · 11 张</span>
          </header>
          <div className="role-grid">
            {daybreakRoles.map((role) => (
              <RoleCard
                key={role.id}
                role={role}
                count={selection[role.id] ?? 0}
                onChange={(count) => updateCount(role.id, count)}
              />
            ))}
          </div>
        </section>
      </main>

      <footer className="sticky-action">
        <div
          className={`selection-summary ${validation.isValid ? 'selection-summary--valid' : ''}`}
          aria-live="polite"
        >
          {validation.setupError ? (
            <>
              <strong>额外中央狼人牌不足</strong>
              <span>{validation.setupError}</span>
            </>
          ) : validation.isValid ? (
            <>
              <strong>✓ 身份牌配置完成</strong>
              <span>{playerCount} 名玩家 + 3 张中央牌</span>
            </>
          ) : (
            <>
              <strong>
                已选择 {validation.selectedCards} / {validation.requiredCards} 张身份牌
              </strong>
              <span>
                {validation.difference > 0
                  ? `还需选择 ${validation.difference} 张`
                  : `请移除 ${Math.abs(validation.difference)} 张`}
              </span>
            </>
          )}
        </div>
        <Button
          icon={<WandSparkles size={18} aria-hidden="true" />}
          onClick={onConfirm}
          disabled={!validation.isValid}
        >
          生成夜晚流程
        </Button>
      </footer>
    </AppShell>
  )
}
