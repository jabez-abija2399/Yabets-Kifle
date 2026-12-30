// The page is complete without this file. It adds the lift state, the copy button and, when it can, the building.
const root = document.documentElement
const keys = [...document.querySelectorAll('[data-key]')]
const roof = document.getElementById('contact')
const lift = [...document.querySelectorAll('.lift a')]

// Position in the story: 0 = hero centred, 1 = floor 3, ... 4 = ground. The roof is told by its own number.
function story() {
  const m = innerHeight / 2
  let v = 0
  for (let i = 0; i < 4; i++) {
    const a = keys[i].getBoundingClientRect(), b = keys[i + 1].getBoundingClientRect()
    const ca = a.top + a.height / 2, cb = b.top + b.height / 2
    v += Math.min(1, Math.max(0, (m - ca) / (cb - ca)))
  }
  return v
}
// 0 while the roof is off screen, 1 once it fills the screen
const roofIn = () => Math.min(1, Math.max(0, (innerHeight - roof.getBoundingClientRect().top) / innerHeight))

function mark() {
  // The backdrop switches to dusk while the street section still covers all of it
  root.classList.toggle('night', roof.getBoundingClientRect().top < innerHeight * 1.05)
  const s = Math.round(story())
  const street = document.getElementById('street').getBoundingClientRect()
  const id = roofIn() > .5 ? 'contact' : street.top < innerHeight / 2 ? '' : s ? keys[s].id : ''
  root.classList.toggle('reading', street.top < innerHeight * .75 && street.bottom > innerHeight * .25)
  for (const a of lift) a.hash === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')
}
addEventListener('scroll', mark, { passive: true })
mark()

const copy = document.getElementById('copy'), said = document.getElementById('copied')
if (navigator.clipboard) {
  copy.hidden = false
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('yabetskifle9@gmail.com'); said.textContent = 'Address copied.' }
    catch { said.textContent = 'Your browser blocked copying. The address is written above.' }
  })
}

// Has the reader moved by themselves yet? If not, a link such as #contact still decides the position
let touched = false
for (const t of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(t, () => (touched = true), { passive: true, once: true })

const net = navigator.connection
const thrifty = net && (net.saveData || /2g/.test(net.effectiveType || ''))
const hasGL = (() => { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } })()
if (hasGL && !thrifty) {
  (window.requestIdleCallback || setTimeout)(async () => {
    try { (await import('./building.js')).start({ story, roofIn, keys, mark, touched: () => touched }) }
    catch (e) { root.classList.remove('ready'); console.warn('3D view not available', e) }
  })
}
