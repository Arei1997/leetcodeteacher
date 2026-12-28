import { useCallback, useEffect, useState } from 'react'
import { lessons as realLessons } from '../content'
import { devFixtureLessons } from './dev/fixture'
import { homeHref, lessonHref, parseHashRoute, type Route } from './lib/router'
import {
  clearDraft,
  loadProgress,
  markExerciseSolved,
  markLessonCompleted,
  markLessonVisited,
  markQuizSolved,
  saveProgress,
  setDraft,
  type ProgressState,
} from './lib/storage'
import { FileList } from './components/FileList'
import { TopBar } from './components/TopBar'
import { HomePage } from './pages/HomePage'
import { LessonPage } from './pages/LessonPage'

export function App() {
  const [route, setRoute] = useState<Route>(() =>
    typeof window !== 'undefined' ? parseHashRoute(window.location.hash) : { kind: 'home' },
  )
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress())

  // Keep hash routing synced with browser Back/Forward and manual hash edits
  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash))
      window.scrollTo({ top: 0 })
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const updateProgress = useCallback((updater: (prev: ProgressState) => ProgressState) => {
    setProgress((prev) => {
      const next = updater(prev)
      if (next !== prev) {
        saveProgress(next)
      }
      return next
    })
  }, [])

  // Shipped app uses real `lessons` from src/content. Dev fixture is only accessible via #/dev in DEV mode.
  const isDevRoute = import.meta.env.DEV && route.kind === 'dev-fixture'
  const activeLessons = isDevRoute ? devFixtureLessons : realLessons
  const activeLessonId =
    route.kind === 'lesson'
      ? route.lessonId
      : isDevRoute
        ? route.lessonId
        : undefined

  // Record lesson visits for real lessons
  useEffect(() => {
    if (!activeLessonId || isDevRoute) return
    const exists = activeLessons.some((l) => l.id === activeLessonId)
    if (!exists) return
    updateProgress((prev) => markLessonVisited(prev, activeLessonId))
  }, [activeLessonId, activeLessons, isDevRoute, updateProgress])

  const activeLessonIndex = activeLessonId
    ? activeLessons.findIndex((l) => l.id === activeLessonId)
    : -1
  const activeLesson = activeLessonIndex >= 0 ? activeLessons[activeLessonIndex] : undefined

  const linkForLesson = isDevRoute
    ? (id: string, problem?: number) => lessonHref(id, problem).replace('#/lesson/', '#/dev/')
    : lessonHref
  const linkForHome = isDevRoute ? '#/dev' : homeHref()

  // Keep document title helpful for browser history & tabs
  useEffect(() => {
    if (activeLesson) {
      document.title = `${activeLesson.title} — LeetCode Teacher`
    } else {
      document.title = 'LeetCode Teacher'
    }
  }, [activeLesson])

  return (
    <div className={activeLessonId ? 'app-shell' : 'app-shell app-shell--home'}>
      <a
        href="#main-content"
        className="skip-link"
        onClick={(e) => {
          // The hash holds the route, so move focus without following the link.
          e.preventDefault()
          document.getElementById('main-content')?.focus()
        }}
      >
        Skip to content
      </a>

      <FileList lessons={activeLessons} progress={progress} activeId={activeLessonId} lessonLinkFn={linkForLesson} />

      {!activeLessonId ? (
          <HomePage
            lessons={activeLessons}
            progress={progress}
            lessonLinkFn={linkForLesson}
          />
        ) : activeLesson ? (
          <LessonPage
            key={activeLesson.id}
            lesson={activeLesson}
            problem={route.kind === 'home' ? undefined : route.problem}
            lessonIndex={activeLessonIndex}
            totalLessons={activeLessons.length}
            nextLesson={
              activeLessonIndex < activeLessons.length - 1
                ? activeLessons[activeLessonIndex + 1]
                : undefined
            }
            progress={progress}
            homeLink={linkForHome}
            lessonLinkFn={linkForLesson}
            onToggleComplete={(id, done) =>
              updateProgress((prev) => markLessonCompleted(prev, id, done))
            }
            onQuizSolved={(id, blockIndex) =>
              updateProgress((prev) => markQuizSolved(prev, id, blockIndex))
            }
            onExerciseSolved={(id, exKey, totalEx) =>
              updateProgress((prev) => markExerciseSolved(prev, id, exKey, totalEx))
            }
            onDraftChange={(exKey, code) => updateProgress((prev) => setDraft(prev, exKey, code))}
            onDraftClear={(exKey) => updateProgress((prev) => clearDraft(prev, exKey))}
          />
        ) : (
          <>
          <TopBar />
          <main id="main-content" tabIndex={-1} className="not-found">
            <h1>Lesson not found</h1>
            <p>
              We could not find a lesson with ID <code>{activeLessonId}</code>. It may have moved
              or not be published yet.
            </p>
            <a href={linkForHome} className="btn btn--primary">
              Back to all lessons
            </a>
          </main>
          </>
        )}
    </div>
  )
}
