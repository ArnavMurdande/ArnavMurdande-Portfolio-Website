export const themes = {
  lily: 'Minimal',
  voyage: 'Grand Voyage',
  sorcery: 'Jujutsu',
  race: 'Formula 1',
  arcade: 'Arcade',
  impasto: 'Van Gogh',
  mumbai: 'Mumbai',
}
export function artwork(theme, exit = false) {
  if (theme === 'sorcery') return '/domain/shibuya.webp'
  if (theme === 'lily') return '/art/porcelain.webp'
  if (exit && ['impasto', 'mumbai', 'arcade'].includes(theme)) return '/art/' + theme + '-exit.webp'
  if (theme === 'impasto') return '/art/impasto-tile.webp'
  return '/art/' + (theme === 'arcade' ? 'arcade-city' : theme) + '.webp'
}
export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const clamp = (x) => Math.max(0, Math.min(1, x))
export function moveTo(top) {
  window.scrollTo({ top, behavior: reduced() ? 'instant' : 'smooth' })
}
export function jump(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: reduced() ? 'instant' : 'smooth' })
}
