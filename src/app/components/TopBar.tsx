import type { ReactNode } from 'react'

interface TopBarProps {
  left?: ReactNode
  center?: ReactNode
  right?: ReactNode
}

export function TopBar({ left, center, right }: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar-side">{left}</div>
      {center && <div className="topbar-center">{center}</div>}
      <div className="topbar-side topbar-side--end">{right}</div>
    </header>
  )
}
