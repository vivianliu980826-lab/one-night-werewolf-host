import { Settings } from 'lucide-react'
import { Button } from '../components/Button'
import { MoonMark } from '../components/MoonMark'

interface HomePageProps {
  onStart: () => void
  onSettings: () => void
}

export function HomePage({ onStart, onSettings }: HomePageProps) {
  return (
    <main className="home-page">
      <div className="home-page__topline">
        <span>VOICE MODERATOR</span>
        <span>NO. 01</span>
      </div>

      <section className="home-page__hero">
        <MoonMark />
        <p className="eyebrow">一场只属于今夜的推理</p>
        <h1>一夜狼人杀</h1>
        <p className="home-page__subtitle">今晚，会是谁在说谎？</p>
      </section>

      <div className="home-page__actions">
        <Button fullWidth onClick={onStart}>开始一局</Button>
        <button className="text-action" onClick={onSettings}>
          <Settings size={16} aria-hidden="true" />
          主持设置
        </button>
      </div>
    </main>
  )
}
