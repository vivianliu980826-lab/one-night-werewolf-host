interface MoonMarkProps {
  small?: boolean
}

export function MoonMark({ small = false }: MoonMarkProps) {
  return (
    <div className={`moon-mark ${small ? 'moon-mark--small' : ''}`} aria-hidden="true">
      <span className="moon-mark__orbit" />
      <span className="moon-mark__moon" />
      <span className="moon-mark__star moon-mark__star--one" />
      <span className="moon-mark__star moon-mark__star--two" />
    </div>
  )
}
