import { Camera } from 'lucide-react'
import { actions, selectLens, useStore } from '../lib/store'
import { site } from '../data/config'
import { LensCard } from '../components/LensCard'
import { formatDate } from '../lib/util'

export function SignatureDay() {
  const posts = useStore(selectLens)

  return (
    <div className="view-scroll">
      <div className="mx-auto max-w-[1300px] px-4 pb-36 pt-24 sm:pb-24 sm:px-8">
        <header className="mb-10 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
          <div>
            <p className="eyebrow">
              Signature Day · {formatDate(site.signatureDay)}
            </p>
            <h2 className="font-serif text-[44px] italic leading-[0.95] sm:text-7xl">
              Through <span className="text-ink-faint">your</span> lens.
            </h2>
            <p className="mt-4 max-w-lg text-ink-soft">
              The last day: markers, white shirts and too many photos. Take a picture as you are right now, sign your name across it, and leave it here for everyone.
            </p>
          </div>
          <div className="flex flex-col items-start gap-3 lg:items-end">
            <button onClick={() => actions.open({ kind: 'lens' })} className="btn-primary h-11 px-5">
              <Camera size={17} /> Add your lens
            </button>

          </div>
        </header>

        {/* the shirt: every name, signed */}
        <section className="shirt mb-12" aria-label="Everyone who signed">
          <div className="mb-3 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-[#1E1B16]/50">
            <span>The shirt</span>
            <span>{posts.length} signatures</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1">
            {posts.map((p, i) => (
              <button
                key={p.id}
                onClick={() => actions.open({ kind: 'lensView', id: p.id })}
                className="shirt-sign font-hand leading-none"
                style={{ color: p.ink, rotate: `${((i * 53) % 21) - 10}deg`, fontSize: `${26 + ((i * 7) % 18)}px` }}
                title={p.message}
              >
                {p.name}
              </button>
            ))}
            <button onClick={() => actions.open({ kind: 'lens' })} className="shirt-sign rounded-full border-2 border-dashed border-[#1E1B16]/25 px-4 py-1 font-hand text-2xl text-[#1E1B16]/45 transition hover:border-accent hover:text-accent">
              + your name
            </button>
          </div>
        </section>

        <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4">
          {posts.map((p, i) => (
            <div key={p.id} className="rise" style={{ animationDelay: `${Math.min(i, 12) * 35}ms` }}>
              <LensCard p={p} onClick={() => actions.open({ kind: 'lensView', id: p.id })} />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
