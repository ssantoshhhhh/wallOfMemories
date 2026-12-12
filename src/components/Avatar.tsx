import { useState } from 'react'
import type { Member } from '../data/types'
import { hashString } from '../lib/random'
import { initials } from '../lib/util'
import { RevealImg } from './RevealImg'

const PALETTES = [
  ['#EFE6DC', '#9C6B4E'],
  ['#E4EAE1', '#5E7A5A'],
  ['#E2E8EF', '#55708C'],
  ['#EFE3E5', '#97606B'],
  ['#ECE8DA', '#8A7A45'],
  ['#E7E3EE', '#6E6190'],
]

/**
 * A member's photo. With `develop` (default on for cards) it "focuses in" from a colour mosaic
 * right after a page opens, or softly fades in otherwise (see RevealImg). Falls back to initials.
 */
export function Avatar({ member, className = '', full = false, develop = !full }: { member: Member; className?: string; full?: boolean; develop?: boolean }) {
  const [failed, setFailed] = useState(false)
  const src = full ? member.photo : member.thumb ?? member.photo
  if (src && !failed) {
    if (develop)
      return (
        <RevealImg
          src={src}
          alt={member.name}
          className={`h-full w-full object-cover object-[50%_28%] ${className}`}
          position={member.focus ?? '50% 28%'}
          onError={() => setFailed(true)}
          background={full ? member.thumb : undefined}
        />
      )
    return (
      <img
        src={src}
        alt={member.name}
        className={`h-full w-full object-cover object-[50%_28%] ${className}`}
        draggable={false}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        style={{
          objectPosition: member.focus,
          ...(full && member.thumb ? { backgroundImage: `url(${member.thumb})`, backgroundSize: 'cover', backgroundPosition: member.focus ?? '50% 28%' } : null),
        }}
      />
    )
  }
  const h = hashString(member.id)
  const [bg, fg] = PALETTES[h % PALETTES.length]
  return (
    <svg viewBox="0 0 100 114" preserveAspectRatio="xMidYMid slice" className={`h-full w-full ${className}`} role="img" aria-label={member.name}>
      <rect width="100" height="114" fill={bg} />
      <text x="50" y="68" textAnchor="middle" fontFamily="Instrument Serif, Georgia, serif" fontStyle="italic" fontSize="36" fill={fg}>
        {initials(member.name)}
      </text>
    </svg>
  )
}
