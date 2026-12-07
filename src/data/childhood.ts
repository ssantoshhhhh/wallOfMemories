/**
 * Where the child's head is in each childhood photo, so the photo can be framed on the
 * face and the graduation cap placed on top. Values are fractions of the image:
 *   cx, cy  centre of the head (hair-top to chin)  ·  head  head width ÷ image width
 *   top     y of the top of the hair (optional, places the cap precisely)
 *   tilt    head tilt in degrees (optional)
 * Photos not listed fall back to DEFAULT_FOCUS.
 */
export interface Focus {
  cx: number
  cy: number
  head: number
  top?: number
  tilt?: number
}

export const DEFAULT_FOCUS: Focus = { cx: 0.5, cy: 0.3, head: 0.3 }

export const childhoodFocus: Record<string, Focus> = {
  '23B91A0722': { cx: 0.717, cy: 0.357, head: 0.208, top: 0.225 },
  '23B91A0739': { cx: 0.5, cy: 0.35, head: 0.46, top: 0.12, tilt: -3 },
  '23B91A0745': { cx: 0.49, cy: 0.243, head: 0.24, top: 0.087 },
  '24B95A0712': { cx: 0.532, cy: 0.162, head: 0.294, top: 0.07 },
}
