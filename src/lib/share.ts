import { actions } from './store'

export async function share(hash: string, title: string) {
  const url = `${location.origin}${location.pathname}${hash}`
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      await navigator.share({ title, url })
      return
    }
    await navigator.clipboard.writeText(url)
    actions.toast('Link copied 🔗')
  } catch {
    /* user cancelled */
  }
}
