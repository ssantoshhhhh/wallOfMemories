import type { Memory, Note } from './types'

/**
 * Class memories shown to everyone. Starts empty: add real ones here
 * (put photos in /public/memories) or pin them from the app.
 *
 * { id: 'farewell', title: 'Farewell night', date: '2027-05-08', tag: 'Farewell',
 *   image: '/memories/farewell.jpg', aspect: 4 / 3, people: ['23b91a0701'] }
 */
export const seedMemories: Memory[] = []

/** Optional sticky notes on the wall. */
export const notes: Note[] = []
