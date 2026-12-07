import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { getState, setState, useStore } from './lib/store'
import { Wall } from './views/Wall'
import { People } from './views/People'
import { Header } from './components/Header'
import { PersonSheet } from './components/PersonSheet'
import { Replay } from './components/Replay'
import { CommandPalette } from './components/CommandPalette'
import { MusicPlayer } from './components/MusicPlayer'
import { Intro } from './components/Intro'
import { Toast } from './components/Toast'
import { Mascot } from './components/Mascot'
import { Cursor } from './components/Cursor'
import { FlightGhost } from './components/FlightGhost'
import { easeOut } from './lib/motion'

function readHash() {
  const [, a, b] = location.hash.replace(/^#/, '').split('/')
  if (a === 'person' && b) setState({ modal: { kind: 'person', id: b } })
  else if (a === 'people') setState({ view: 'people', modal: null })
  else setState({ view: 'wall', modal: null })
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
  const [intro, setIntro] = useState(() => !seenIntro() && !/#\/person\//.test(location.hash))

  useEffect(() => {
    window.addEventListener('hashchange', readHash)
    return () => window.removeEventListener('hashchange', readHash)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#111110' : '#F6F5F2')
  }, [theme])

  // state → URL (shareable links to a person)
  useEffect(() => {
    const m = getState().modal
    const hash = m?.kind === 'person' ? `#/person/${m.id}` : view === 'people' ? '#/people' : ''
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
          {view === 'people' && (
            <motion.div
              key="people"
              className="absolute inset-0 bg-paper will-change-[opacity,transform]"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.38, ease: easeOut } }}
              exit={{ opacity: 0, transition: { duration: 0.16, ease: 'easeOut' } }}
            >
              <People />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Header />
      <MusicPlayer />
      <CommandPalette />
      <Toast />
      {!intro && <Mascot />}

      <AnimatePresence>
        {modal?.kind === 'person' && <PersonSheet key={`p-${modal.id}`} id={modal.id} />}
        {modal?.kind === 'replay' && <Replay key="replay" />}
      </AnimatePresence>

      <FlightGhost />
      <AnimatePresence>{intro && <Intro onDone={finishIntro} />}</AnimatePresence>
      <Cursor />
    </>
  )
}
