export type Route =
  | { kind: 'home' }
  /** `problem` is 1-based. Without it, the lesson text is shown. */
  | { kind: 'lesson'; lessonId: string; problem?: number }
  | { kind: 'dev-fixture'; lessonId?: string; problem?: number }

export function parseHashRoute(hash: string): Route {
  const cleaned = hash.replace(/^#/, '').replace(/^\/+/, '').trim()
  const parts = cleaned.split('/').map((p) => {
    try {
      return decodeURIComponent(p)
    } catch {
      return p
    }
  })
  const problem = /^[1-9]\d*$/.test(parts[2] ?? '') ? Number(parts[2]) : undefined

  if (parts[0] === 'lesson' && parts[1]) {
    return { kind: 'lesson', lessonId: parts[1], problem }
  }
  if (parts[0] === 'dev') {
    return { kind: 'dev-fixture', lessonId: parts[1] || undefined, problem }
  }
  return { kind: 'home' }
}

export function lessonHref(lessonId: string, problem?: number): string {
  return `#/lesson/${encodeURIComponent(lessonId)}${problem ? `/${problem}` : ''}`
}

export function homeHref(): string {
  return '#/'
}
