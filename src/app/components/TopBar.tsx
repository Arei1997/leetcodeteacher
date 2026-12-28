import type { ReactNode } from 'react'
import { homeHref } from '../lib/router'

interface TopBarProps {
  left?: ReactNode
  center?: ReactNode
  right?: ReactNode
}

export function TopBar({ left, center, right }: TopBarProps) {
  return (
    <header className="topbar">
      <div className="topbar-side">
        <a href={homeHref()} className="brand" aria-label="LeetCode Teacher home">
          <span className="brand-mark" aria-hidden="true">
            L
          </span>
        </a>
        {left}
      </div>
      {center && <div className="topbar-center">{center}</div>}
      <div className="topbar-side topbar-side--end">{right}</div>
    </header>
  )
}
