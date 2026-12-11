import { useSyncExternalStore } from 'react'

/**
 * Snap, the little camera who lives in the corner.
 * Anything in the app can make Snap react: mascot.say('pinned').
 */
export type Gesture = 'wave' | 'happy' | 'curious' | 'point' | 'wink' | 'celebrate' | 'wake' | 'flash' | 'sleep'
export type Context =
  | 'welcome'
  | 'welcomeBack'
  | 'explore'
  | 'idle'
  | 'sleep'
  | 'wake'
  | 'stacked'
  | 'spread'
  | 'memberClosed'
  | 'music'
  | 'home'
  | 'kid'
  | 'tap'
  | 'sticker'
  | 'view:people'
  | 'view:wall'
  | 'view:guess'

type Line = { text: string[]; gesture: Gesture }

const LINES: Record<Context, Line[]> = {
  welcome: [{ text: ["Hi! I'm Snap.", 'Tap me.'], gesture: 'wave' }],
  welcomeBack: [
    { text: ['Oh hey,', "you're back!"], gesture: 'happy' },
    { text: ['Again?', 'Same honestly.'], gesture: 'wink' },
    { text: ['Knew you', "couldn't stay away."], gesture: 'curious' },
  ],
  explore: [
    { text: ['Find yourself.', 'Judge the pose.'], gesture: 'curious' },
    { text: ['Tap a face.', 'Flip it over.'], gesture: 'point' },
    { text: ['One batch.', 'Zero bad angles.'], gesture: 'happy' },
  ],
  idle: [
    { text: ['Psst.', 'Tap me.'], gesture: 'point' },
    { text: ['Still here?', 'Me too.'], gesture: 'wink' },
    { text: ['Tap a face.', 'Flip it over.'], gesture: 'curious' },
    { text: ['Bored?', 'Make a pile.'], gesture: 'point' },
  ],
  sleep: [{ text: ['Zzz…'], gesture: 'sleep' }],
  wake: [
    { text: ['Huh? I was', 'just resting', 'my lens.'], gesture: 'wake' },
    { text: ["I'm up!", "I'm up!"], gesture: 'wake' },
  ],
  stacked: [
    { text: ['Ta-da.', 'One big pile.'], gesture: 'celebrate' },
    { text: ['Tap me again', 'to spread out.'], gesture: 'point' },
  ],
  spread: [
    { text: ['And back', 'on the wall.'], gesture: 'happy' },
    { text: ['Neat again.', 'Mostly.'], gesture: 'wink' },
  ],
  memberClosed: [
    { text: ['Good one.'], gesture: 'happy' },
    { text: ["Who's next?"], gesture: 'curious' },
    { text: ['Remember', 'that face?'], gesture: 'wink' },
  ],
  music: [
    { text: ['Ooh.', 'This one slaps.'], gesture: 'happy' },
    { text: ['Soundtrack', 'on.'], gesture: 'wave' },
  ],
  home: [
    { text: ['Home base.'], gesture: 'wave' },
    { text: ['Back to', 'the start.'], gesture: 'happy' },
  ],
  kid: [
    { text: ['Awww.', 'Tiny grad!'], gesture: 'happy' },
    { text: ['Look at', 'that face!'], gesture: 'celebrate' },
  ],
  sticker: [
    { text: ['Sticky', 'situation.'], gesture: 'wink' },
    { text: ['Peel. Stick.', 'Repeat.'], gesture: 'happy' },
    { text: ['Ooh, put it', 'on someone.'], gesture: 'curious' },
    { text: ['Interior', 'designer era.'], gesture: 'point' },
  ],
  tap: [
    { text: ['Click!', 'Got you.'], gesture: 'flash' },
    { text: ['Hey!', 'That tickles.'], gesture: 'happy' },
    { text: ['Smile!'], gesture: 'flash' },
  ],
  'view:people': [{ text: ['Roll call!', 'All of us.'], gesture: 'wave' }],
  'view:wall': [{ text: ['The wall!', 'Drag around.'], gesture: 'wave' }],
  'view:guess': [
    { text: ['Guess who!', 'No cheating.'], gesture: 'wink' },
    { text: ['Tiny faces.', 'Big guesses.'], gesture: 'curious' },
  ],
}

interface MascotState {
  text: string[] | null
  gesture: Gesture | null
  nonce: number
  sleeping: boolean
}

let state: MascotState = { text: null, gesture: null, nonce: 0, sleeping: false }
const subs = new Set<() => void>()
const set = (p: Partial<MascotState>) => {
  state = { ...state, ...p }
  subs.forEach((f) => f())
}
const lastPick = new Map<Context, number>()

export const mascot = {
  say(ctx: Context) {
    const pool = LINES[ctx]
    let i = Math.floor(Math.random() * pool.length)
    if (pool.length > 1 && i === lastPick.get(ctx)) i = (i + 1) % pool.length
    lastPick.set(ctx, i)
    set({ text: pool[i].text, gesture: pool[i].gesture, nonce: state.nonce + 1, sleeping: ctx === 'sleep' })
  },
  hush() {
    set({ text: null })
  },
  wakeIfSleeping() {
    if (state.sleeping) mascot.say('wake')
  },
  get sleeping() {
    return state.sleeping
  },
}

export function useMascot() {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb)
      return () => subs.delete(cb)
    },
    () => state,
  )
}
