/**
 * Hand corrections that survive re-running scripts/process-photos.py.
 *
 *  nicknames  the short name shown on cards, the cursor tag and profiles (keyed by registration number)
 *  photoFocus which part of a portrait to keep when it's cropped into a card (CSS object-position).
 *             Default is '50% 28%'. Raise the second number to show more of the lower part of the photo.
 */
export const nicknames: Record<string, string> = {
  '23B91A0727': 'Sri Ram',
  '23B91A0733': 'Rama Krishna',
  '23B91A0736': 'Satya',
  '23B91A0740': 'Santosh',
  '23B91A0746': 'Aishwarya',
  '23B91A0757': 'Geethika',
  '24B95A0702': 'Giri',
  '24B95A0708': 'Achyuta Varma',
  '24B95A0714': 'Siva Sai',
}

export const photoFocus: Record<string, string> = {
  '23B91A0734': '50% 62%', // tall photo: the face sits in the lower half
  '23B91A0726': '50% 0%', // photo lower: keep the top of the head in
  '23B91A0730': '50% 4%', // photo lower: keep the top of the head in
  '24B95A0702': '50% 90%', // photo higher: he stands in the lower part of the picture
}
