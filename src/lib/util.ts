export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')

/** Names in the roster are surname-first ("Barakata Tarun Swamy") → the given name is "Tarun". */
export function firstName(name: string) {
  const parts = name.split(/\s+/).filter(Boolean)
  if (parts.length < 2) return parts[0] ?? name
  const skip = new Set(['sri', 'sai', 'naga', 'venkata', 'satya', 'lakshmi'])
  const given = parts.slice(1).filter((p) => p.replace(/\./g, '').length > 2)
  return given.find((p) => !skip.has(p.toLowerCase())) ?? given[0] ?? parts[1]
}

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}
