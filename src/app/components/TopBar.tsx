import type { ReactNode } from 'react'

interface TopBarProps {
  left?: ReactNode
  center?: ReactNode
}

export function TopBar({ left, center }: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar-side">{left}</div>
      {center && <div className="topbar-center">{center}</div>}
    </header>
  )
}
