import type { Member } from '../data/types'
import { portraitSize } from '../components/cards'
import { STICKERS } from '../components/Stickers'
import { hashString, mulberry32, shuffle } from './random'

export type WallItem =
  | { kind: 'hero'; id: 'hero' }
  | { kind: 'person'; id: string; member: Member }

export interface Placed {
  item: WallItem
  x: number
  y: number
  w: number
  h: number
  rot: number
  tape: number
}

export interface PlacedSticker {
  id: string
  x: number
  y: number
  w: number
  h: number
  rot: number
}

export interface Tile {
  items: Placed[]
  stickers: PlacedSticker[]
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
  }
}

/** Packs every card into a seamless, repeatable tile (masonry columns w/ jitter). */
export function buildTile(members: Member[]): Tile {
  const rand = mulberry32(hashString(`${members.length}`) ^ 0x2027)
  const pool: WallItem[] = members.map((m) => ({ kind: 'person' as const, id: m.id, member: m }))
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
  return { items: placed, stickers: placeStickers(placed, W, H, rand), W, H, hero: placed.find((p) => p.item.kind === 'hero')! }
}

type Box = { x: number; y: number; w: number; h: number }
const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))

/**
 * Drops each sticker into the emptiest spot of the tile (mostly the gutters between columns).
 * A sticker may nick a card's corner, like a real sticker would, but never covers a face.
 */
function placeStickers(cards: Placed[], W: number, H: number, rand: () => number): PlacedSticker[] {
  // the tile repeats, so cards from neighbouring copies count too
  const solid: (Box & { k: number })[] = []
  for (const c of cards) {
    const k = c.item.kind === 'hero' ? 6 : 1
    for (const [ox, oy] of [[0, 0], [W, 0], [-W, 0], [0, H], [0, -H]]) solid.push({ x: c.x + ox, y: c.y + oy, w: c.w, h: c.h, k })
  }
  const out: PlacedSticker[] = []
  // spread them over the tile: one sticker per horizontal band
  const band = H / STICKERS.length
  STICKERS.forEach((s, i) => {
    let best: PlacedSticker | null = null
    let bestScore = Infinity
    for (let t = 0; t < 90; t++) {
      const x = rand() * (W - s.w)
      const y = Math.min(H - s.h, Math.max(0, (i + rand()) * band - s.h / 2))
      const box = { x, y, w: s.w, h: s.h }
      let score = 0
      for (const c of solid) score += overlap(box, c) * c.k
      for (const o of out) score += overlap(box, { x: o.x - 30, y: o.y - 30, w: o.w + 60, h: o.h + 60 }) * 4
      if (score < bestScore) {
        bestScore = score
        best = { id: s.id, x, y, w: s.w, h: s.h, rot: (rand() - 0.5) * 26 }
      }
    }
    out.push(best!)
  })
  return out
}
