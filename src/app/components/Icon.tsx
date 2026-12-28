const PATHS = {
  play: 'M7 4.5v15l12-7.5z',
  stop: 'M6 6h12v12H6z',
  pause: 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z',
  list: 'M4 6h16M4 12h16M4 18h16',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  reset: 'M4 4v6h6M4.6 10A8 8 0 1 1 4 14',
  check: 'M4.5 12.5l5 5 10-11',
  code: 'M8 7l-5 5 5 5M16 7l5 5-5 5',
  book: 'M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z',
  terminal: 'M4 6l6 6-6 6M12 18h8',
  external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  eyeOff: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM4 4l16 16',
  chat: 'M4 5h16v11H10l-5 4v-4H4z',
  close: 'M6 6l12 12M18 6L6 18',
  dockLeft: 'M4 5h16v14H4zM10 5v14',
  dockRight: 'M4 5h16v14H4zM14 5v14',
  dockBottom: 'M4 5h16v14H4zM4 13h16',
  dockTabs: 'M4 5h16v14H4zM4 10h16M12 5v5',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4',
} as const

export type IconName = keyof typeof PATHS

const FILLED: readonly IconName[] = ['play', 'stop', 'pause']

export function Icon({ name, size = 16 }: { name: IconName; size?: number }) {
  const filled = FILLED.includes(name)
  return (
    <svg
      className="icon"
      data-icon={name}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
