import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { getState, hydrate, setState, useStore } from './lib/store'
import type { ViewId } from './data/types'
import { Wall } from './views/Wall'
import { Gallery } from './views/Gallery'
import { Timeline } from './views/Timeline'
import { People } from './views/People'
import { Whispers } from './views/Whispers'
import { SignatureDay } from './views/SignatureDay'
import { WhisperComposer } from './components/WhisperComposer'
import { LensComposer } from './components/LensComposer'
import { LensViewer } from './components/LensViewer'
import { Header } from './components/Header'
import { MemoryViewer } from './components/MemoryViewer'
import { PersonSheet } from './components/PersonSheet'
import { AddMemory } from './components/AddMemory'
import { Replay } from './components/Replay'
import { CommandPalette } from './components/CommandPalette'
import { MusicPlayer } from './components/MusicPlayer'
import { Intro } from './components/Intro'
import { Toast } from './components/Toast'
import { easeOut } from './lib/motion'

const VIEWS: ViewId[] = ['wall', 'gallery', 'timeline', 'people', 'whispers', 'signday']

function readHash() {
  const [, a, b] = location.hash.replace(/^#/, '').split('/')
  if (a === 'memory' && b) setState({ modal: { kind: 'memory', id: b } })
  else if (a === 'person' && b) setState({ modal: { kind: 'person', id: b } })
  else if (a === 'lens' && b) setState({ view: 'signday', modal: { kind: 'lensView', id: b } })
  else if (VIEWS.includes(a as ViewId)) setState({ view: a as ViewId, modal: null })
  else if (!a) setState({ view: 'wall', modal: null })
}

// read the deep link once, before the first render, so the URL sync below can't clobber it
readHash()

function seenIntro() {
  try {
    return sessionStorage.getItem('ml-intro') === '1'
  } catch {
    return false
  }
}

export default function App() {
  const view = useStore((s) => s.view)
  const modal = useStore((s) => s.modal)
  const theme = useStore((s) => s.theme)
  const [intro, setIntro] = useState(() => !seenIntro() && !/#\/(memory|person|lens)\//.test(location.hash))

  useEffect(() => {
    hydrate()
    window.addEventListener('hashchange', readHash)
    return () => window.removeEventListener('hashchange', readHash)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#111110' : '#F6F5F2')
  }, [theme])

  // state → URL (shareable deep links)
  useEffect(() => {
    const m = getState().modal
    const hash = m?.kind === 'memory' ? `#/memory/${m.id}` : m?.kind === 'person' ? `#/person/${m.id}` : m?.kind === 'lensView' ? `#/lens/${m.id}` : view === 'wall' ? '' : `#/${view}`
    if (location.hash !== hash) history.replaceState(null, '', hash || location.pathname)
  }, [view, modal])

  const finishIntro = () => {
    try {
      sessionStorage.setItem('ml-intro', '1')
    } catch {
      /* ignore */
    }
    setIntro(false)
  }

  return (
    <>
      <main className="fixed inset-0 overflow-hidden bg-paper text-ink">
        <div className={view === 'wall' ? '' : 'invisible pointer-events-none'} aria-hidden={view !== 'wall'}>
          <Wall />
        </div>
        <AnimatePresence initial={false}>
          {view !== 'wall' && (
            <motion.div
              key={view}
              className="absolute inset-0 bg-paper will-change-[opacity,transform]"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.38, ease: easeOut } }}
              exit={{ opacity: 0, transition: { duration: 0.16, ease: 'easeOut' } }}
            >
              {view === 'gallery' && <Gallery />}
              {view === 'timeline' && <Timeline />}
              {view === 'people' && <People />}
              {view === 'whispers' && <Whispers />}
              {view === 'signday' && <SignatureDay />}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Header />
      <MusicPlayer />
      <CommandPalette />
      <Toast />

      <AnimatePresence>
        {modal?.kind === 'memory' && <MemoryViewer key="memory" id={modal.id} list={modal.list} />}
        {modal?.kind === 'person' && <PersonSheet key={`p-${modal.id}`} id={modal.id} />}
        {modal?.kind === 'add' && <AddMemory key="add" />}
        {modal?.kind === 'replay' && <Replay key="replay" />}
        {modal?.kind === 'whisper' && <WhisperComposer key="whisper" initialTo={modal.to} />}
        {modal?.kind === 'lens' && <LensComposer key="lens" />}
        {modal?.kind === 'lensView' && <LensViewer key={`l-${modal.id}`} id={modal.id} />}
      </AnimatePresence>

      <AnimatePresence>{intro && <Intro onDone={finishIntro} />}</AnimatePresence>
    </>
  )
}
