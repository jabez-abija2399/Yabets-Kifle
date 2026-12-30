import * as T from 'three'
import { build, H, W, FLOORS } from './model.js'
import harif from './assets/harif.webp'
import gojoline from './assets/gojoline.webp'
import afridea from './assets/afridea.webp'
import munich from './assets/munich.webp'

const mix = (a, b, t) => a + (b - a) * t
const clamp = t => Math.min(1, Math.max(0, t))
const ease = t => t * t * (3 - 2 * t)

export async function start({ story, roofIn, keys, mark, touched, onToy }) {
  const root = document.documentElement, canvas = document.getElementById('stage')
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const roomy = matchMedia('(min-width:60.01em)') // same limit as the style sheet
  const small = Math.min(innerWidth, innerHeight) < 600

  const load = new T.TextureLoader()
  const tex = await Promise.all([munich, afridea, gojoline, harif].map(u => load.loadAsync(u)))
  await document.fonts.load('800 44px Archivo').catch(() => {})

  const gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
  gl.toneMapping = T.ACESFilmicToneMapping
  gl.shadowMap.enabled = true
  gl.shadowMap.type = T.PCFShadowMap
  gl.shadowMap.autoUpdate = false // redrawn only when a shutter or the taxi moves
  tex.forEach(t => { t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy()) })

  const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 1, 160)
  const { world, rooms, taxi, plan, bulbMat } = build(tex, 'Archivo, sans-serif')
  scene.add(world)
  const hemi = new T.HemisphereLight(), sun = new T.DirectionalLight()
  sun.position.set(9, 21, 17); sun.target.position.set(0, 5, 0)
  sun.castShadow = true; sun.shadow.mapSize.setScalar(small ? 1024 : 2048)
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 5, far: 50 })
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 3
  scene.add(hemi, sun, sun.target)

  // Light for day and for dusk. Swapped while the street section hides the stage.
  const sky = { day: ['#dcefff', '#a89a86', 1.9, '#fff0d2', 3.6, 1.05, .3], night: ['#7076c4', '#40304a', 1.15, '#ff9d6b', .85, 1.05, 1.15] }
  let night = null
  function light(n) {
    if (n === night) return
    night = n
    const [a, b, hi, s, si, ex, gl0] = n ? sky.night : sky.day
    hemi.color.set(a); hemi.groundColor.set(b); hemi.intensity = hi
    sun.color.set(s); sun.intensity = si; gl.toneMappingExposure = ex
    rooms.forEach(r => (r.glow.value = gl0))
    bulbMat.color.set(n ? '#ffd27a' : '#f4f4ee'); plan.visible = n
  }

  // Camera stops: hero, floors 3..0, then the roof. w/h = what must fit in the free area.
  const mid = k => k * H + H / 2 + .08
  const stops = [
    { x: 1.5, y: 6.1, az: .5, el: .19, w: 16.6, h: 17.4 },
    ...[3, 2, 1, 0].map((k, i) => ({ x: .1, y: mid(k), az: i % 2 ? .1 : .24, el: .035, w: 8.8, h: 4, close: 1 })),
  ]
  const roofA = { x: .3, y: 9.4, az: .95, el: -.02, w: 13, h: 10 }, roofB = { x: .3, y: 11.7, az: .5, el: .2, w: 10.2, h: 8.6 }
  const blend = (a, b, t) => Object.fromEntries(Object.keys(b).concat('close').map(k => [k, mix(a[k] || 0, b[k] || 0, t)]))

  const rest = [.3, .2, .4, .16] // how far each shutter hangs in the first view, by floor
  const lifted = [0, 0, 0, 0], state = { px: 0, py: 0, open: 0, zoom: 0 }
  let toy = -1, hover = -1, taxiX = null, drops = []

  function draw(s, r) {
    const isNight = root.classList.contains('night')
    light(isNight)
    const i = Math.min(3, Math.floor(s)), t = ease(clamp((s - i - .12) / .76))
    let p = isNight ? blend(roofA, roofB, ease(r)) : blend(stops[i], stops[i + 1], t)
    const z = isNight || toy < 0 ? 0 : ease(state.zoom)
    if (z) { // a floor in use: step up to its screen
      const r = rooms[toy], c = r.screen.position
      p = blend(p, { x: c.x, y: c.y + .02, az: toy === 2 ? .3 : .07, el: .05, w: r.sw * 1.1, h: r.sh * 1.2, close: 1 }, z)
    }

    root.classList.toggle('stepped', z > .05)
    let moved = false
    rooms.forEach((room, k) => {
      const near = isNight ? 1 : clamp(1.7 - 1.9 * Math.abs(s - (4 - k)))
      const d = mix(1, rest[k], state.open) * (1 - ease(near)) * (1 - lifted[k])
      if (drops[k] === undefined || Math.abs(drops[k] - d) > .0008) { drops[k] = d; room.setShutter(d); moved = true }
    })
    const x = isNight ? 3.4 : -3.3 + Math.min(s, 1) * 10
    if (x !== taxiX) { taxi.position.x = taxiX = x; moved = true }
    if (moved) gl.shadowMap.needsUpdate = true

    // Fit the subject into the space the words leave free
    const wide = roomy.matches
    const vw = innerWidth, vh = canvas.clientHeight
    const fw = mix(wide ? .6 : p.close ? 1.17 : 1.04, wide ? .56 : .96, z), fh = wide ? .94 : .5
    const tan = Math.tan(cam.fov * Math.PI / 360)
    const dist = Math.max(p.h / fh / 2 / tan, p.w / fw / 2 / tan / (vw / vh))
    const az = p.az + state.px * mix(.34, .1, p.close), el = p.el + state.py * mix(.08, .03, p.close)
    cam.position.set(p.x + Math.sin(az) * Math.cos(el) * dist, p.y + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist)
    cam.lookAt(p.x, p.y, 0)
    // On a phone the top of the screen holds the scene, below the two signs
    cam.setViewOffset(vw, vh, wide ? -vw * mix(.17, .185, p.close) : 0, wide ? 0 : vh * (p.close ? .235 : .215), vw, vh)
    // At street level the pavement would run under the words, so it fades out there
    canvas.style.setProperty('--fade', isNight || !wide ? 1 : 1 - clamp(s - 3))
    gl.render(scene, cam)
  }

  // Quality only ever steps down during a visit, so it cannot flicker
  const steps = [Math.min(devicePixelRatio, 1.75), 1.25, 1, .75].filter((v, i, a) => !i || v < a[0])
  let q = 0, now = story(), aim = now, rn = roofIn(), ra = rn, wasNight = false, ax = 0, ay = 0, run = 0, last = 0, slow = 0, count = 0
  const covered = () => { const b = document.getElementById('street').getBoundingClientRect(); return b.top <= 0 && b.bottom >= innerHeight }

  function size() {
    gl.setPixelRatio(steps[q]); gl.setSize(innerWidth, canvas.clientHeight || innerHeight, false)
    cam.aspect = innerWidth / (canvas.clientHeight || innerHeight); cam.updateProjectionMatrix(); wake()
  }
  function wake() { if (!run && !document.hidden && !covered()) { last = 0; run = requestAnimationFrame(tick) } }
  function tick(ms) {
    run = 0
    const dt = last ? Math.min(100, ms - last) : 16
    if (last) { count++; if (dt > 30) slow++; if (count >= 40) { if (slow > 20 && q < steps.length - 1) { q++; gl.setPixelRatio(steps[q]); gl.setSize(innerWidth, canvas.clientHeight, false) } count = slow = 0 } }
    last = ms
    const n = root.classList.contains('night')
    if (n !== wasNight) { wasNight = n; now = aim; rn = ra } // hidden change of scene, no travel
    const k = calm.matches ? 1 : 1 - Math.exp(-dt / 110), k2 = calm.matches ? 1 : 1 - Math.exp(-dt / 200)
    const goals = [[aim, () => now, v => (now = v), k], [ra, () => rn, v => (rn = v), k], [ax, () => state.px, v => (state.px = v), k2], [ay, () => state.py, v => (state.py = v), k2],
      [toy >= 0 && Math.abs(aim - (4 - toy)) < (roomy.matches ? .36 : .55) ? 1 : 0, () => state.zoom, v => (state.zoom = v), k2],
      [1, () => state.open, v => (state.open = v), calm.matches ? 1 : 1 - Math.exp(-dt / 420)], ...rooms.map((_, f) => [hover === f ? 1 : 0, () => lifted[f], v => (lifted[f] = v), k])]
    let busy = false
    for (const [to, get, set, f] of goals) { const v = get(), d = to - v; if (Math.abs(d) < .0006) set(to); else { set(v + d * f); busy = busy || !calm.matches } }
    // Reduced motion: jump between finished pictures
    draw(calm.matches ? Math.round(now) : now, calm.matches ? 1 : rn)
    window.__frames = (window.__frames || 0) + 1
    if (busy) run = requestAnimationFrame(tick)
  }

  addEventListener('scroll', () => { aim = story(); ra = roofIn(); wake() }, { passive: true })
  addEventListener('resize', () => { aim = story(); ra = roofIn(); mark(); size() })
  document.addEventListener('visibilitychange', wake)
  calm.addEventListener('change', wake)

  // The building turns with the pointer; on the first view a floor opens under it and takes you there
  const ray = new T.Raycaster(), pt = new T.Vector2(), hit = new T.Vector3()
  function floorAt(e) {
    if (aim > .45 || root.classList.contains('night') || e.target.closest('a,button,.panel>*')) return -1
    ray.setFromCamera(pt.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / canvas.clientHeight * 2), cam)
    let best = -1, bd = 1e9
    rooms.forEach((r, k) => { if (ray.ray.intersectBox(r.box, hit)) { const d = hit.distanceTo(ray.ray.origin); if (d < bd) { bd = d; best = k } } })
    return best
  }
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', e => {
    if (!calm.matches) { ax = (e.clientX / innerWidth - .5) * 2; ay = (e.clientY / innerHeight - .5) * 2 }
    hover = floorAt(e); document.body.style.cursor = hover < 0 ? '' : 'pointer'; wake()
  }, { passive: true })
  addEventListener('click', e => { const f = floorAt(e); if (f >= 0) { hover = -1; document.body.style.cursor = ''; location.hash = '#' + keys[4 - f].id } })

  // Somebody used a floor: its screen now shows what they made
  onToy((k, source) => {
    const m = rooms[k].screen.material
    if (m.map.image !== source) { m.map = new T.CanvasTexture(source); m.map.colorSpace = T.SRGBColorSpace; m.map.anisotropy = 4 }
    m.map.needsUpdate = true; toy = k; wake()
  })

  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); root.classList.remove('ready') })
  canvas.addEventListener('webglcontextrestored', () => { root.classList.add('ready'); drops = []; size() })

  // Turning on the stage changes section heights: keep the reader where they were
  const at = keys.map(k => [k, k.getBoundingClientRect().top]).filter(([, y]) => y <= innerHeight / 2).pop()
  root.classList.add('ready')
  const linked = !touched() && location.hash.length > 1 && document.getElementById(location.hash.slice(1))
  if (linked) linked.scrollIntoView({ behavior: 'instant' })
  else if (at && at[0] !== keys[0]) scrollTo({ top: scrollY + at[0].getBoundingClientRect().top - at[1], behavior: 'instant' })
  aim = now = story(); ra = rn = roofIn(); mark(); size()
  window.__calls = () => ({ ...gl.info.render })
}
