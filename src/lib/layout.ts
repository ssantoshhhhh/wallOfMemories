import type { Member, Memory, Note } from '../data/types'
import { memorySize, NOTE_SIZE, portraitSize } from '../components/cards'
import { hashString, mulberry32, shuffle } from './random'

export type WallItem =
  | { kind: 'hero'; id: 'hero' }
  | { kind: 'person'; id: string; member: Member }
  | { kind: 'memory'; id: string; memory: Memory }
  | { kind: 'note'; id: string; note: Note }

export interface Placed {
  item: WallItem
  x: number
  y: number
  w: number
  h: number
  rot: number
  tape: number
}

export interface Tile {
  items: Placed[]
  W: number
  H: number
  hero: Placed
}

export const HERO_SIZE = { w: 360, h: 240 }
const COL_W = 316
const GAP = 40

function sizeOf(it: WallItem) {
  switch (it.kind) {
    case 'hero':
      return HERO_SIZE
    case 'person':
      return portraitSize()
    case 'memory':
      return memorySize(it.memory)
    case 'note':
      return NOTE_SIZE
  }
}

/** Packs every card into a seamless, repeatable tile (masonry columns w/ jitter). */
export function buildTile(members: Member[], memories: Memory[], notes: Note[]): Tile {
  const rand = mulberry32(hashString(`${members.length}:${memories.length}`) ^ 0x2027)
  const pool: WallItem[] = [
    ...members.map((m) => ({ kind: 'person' as const, id: m.id, member: m })),
    ...memories.map((m) => ({ kind: 'memory' as const, id: m.id, memory: m })),
    ...notes.map((n) => ({ kind: 'note' as const, id: n.id, note: n })),
  ]
  const items = shuffle(pool, rand)

  const total = items.reduce((s, it) => s + sizeOf(it).h + GAP, 0) + HERO_SIZE.h
  const cols = Math.max(4, Math.round(Math.sqrt((total * COL_W) / 0.9) / COL_W))
  const heights = new Array(cols).fill(0)
  const placed: Placed[] = []

  const place = (item: WallItem, col: number) => {
    const s = sizeOf(item)
    const jx = item.kind === 'hero' ? 0 : (rand() - 0.5) * 16
    const x = col * COL_W + (COL_W - Math.min(s.w, COL_W + 40)) / 2 + jx
    const y = heights[col] + GAP / 2 + (rand() * 14 - 7)
    heights[col] += s.h + GAP
    placed.push({
      item,
      x,
      y,
      w: s.w,
      h: s.h,
      rot: item.kind === 'hero' ? 0 : (rand() - 0.5) * 3.2,
      tape: Math.floor(rand() * 8),
    })
  }

  // offset columns so rows don't line up
  for (let c = 0; c < cols; c++) heights[c] = (c % 2) * 90 + rand() * 60
  const heroCol = Math.floor(cols / 2)
  heights[heroCol] = Math.max(heights[heroCol], 120)
  place({ kind: 'hero', id: 'hero' }, heroCol)

  for (const it of items) {
    let best = 0
    for (let c = 1; c < cols; c++) if (heights[c] < heights[best]) best = c
    place(it, best)
  }

  const W = cols * COL_W
  const H = Math.max(...heights) + GAP
  return { items: placed, W, H, hero: placed.find((p) => p.item.kind === 'hero')! }
}
