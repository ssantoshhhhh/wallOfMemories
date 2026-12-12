import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { getState, setState, useStore } from './lib/store'
import { Wall } from './views/Wall'
import { People } from './views/People'
import { Guess } from './views/Guess'
import { Header } from './components/Header'
import { PersonSheet } from './components/PersonSheet'
import { Replay } from './components/Replay'
import { Intro } from './components/Intro'
import { Toast } from './components/Toast'
import { Mascot } from './components/Mascot'
import { Cursor } from './components/Cursor'
import { FlightGhost } from './components/FlightGhost'
import { easeOut } from './lib/motion'
import { music } from './lib/music'
import { holdReveals, releaseReveals, revealSoon } from './components/RevealImg'

function readHash() {
  const [, a, b] = location.hash.replace(/^#/, '').split('/')
  if (a === 'person' && b) setState({ modal: { kind: 'person', id: b } })
  else if (a === 'people') setState({ view: 'people', modal: null })
  else if (a === 'guess') setState({ view: 'guess', modal: null })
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
  const [intro, setIntro] = useState(() => {
    const show = !seenIntro() && !/#\/person\//.test(location.hash)
    if (show) holdReveals() // the wall's photos focus in when the intro lifts, not behind it
    return show
  })

  // a random song starts when the site opens (the intro starts it itself when it's shown)
  useEffect(() => {
    if (!intro) music.autostart()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    window.addEventListener('hashchange', readHash)
    return () => window.removeEventListener('hashchange', readHash)
  }, [])

  // state → URL (shareable links to a person)
  useEffect(() => {
    const m = getState().modal
    const hash = m?.kind === 'person' ? `#/person/${m.id}` : view === 'people' ? '#/people' : view === 'guess' ? '#/guess' : ''
    if (location.hash !== hash) history.replaceState(null, '', hash || location.pathname)
  }, [view, modal])

  const finishIntro = () => {
    try {
      sessionStorage.setItem('ml-intro', '1')
    } catch {
      /* ignore */
    }
    setIntro(false)
    revealSoon()
    releaseReveals()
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
              className="dots absolute inset-0 will-change-[opacity,transform]"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.38, ease: easeOut } }}
              exit={{ opacity: 0, transition: { duration: 0.16, ease: 'easeOut' } }}
            >
              <People />
            </motion.div>
          )}
          {view === 'guess' && (
            <motion.div
              key="guess"
              className="dots absolute inset-0 will-change-[opacity,transform]"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.38, ease: easeOut } }}
              exit={{ opacity: 0, transition: { duration: 0.16, ease: 'easeOut' } }}
            >
              <Guess />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <Header />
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
