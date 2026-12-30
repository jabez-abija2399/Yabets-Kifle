// Three floors you can use. Each one draws on a canvas: the room's screen shows it in 3D, the page shows it without 3D.
// Nothing typed here leaves the page.
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const FONT = 'Archivo, "Noto Sans Ethiopic", sans-serif'
const ease = t => 1 - (1 - t) ** 3
let tell = () => {}
export const onToy = f => { tell = f; for (const k in used) f(+k, used[k]) }
const used = {}

function lines(x, text, width, max) {
  const out = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    let w = word
    if (line && x.measureText(line + ' ' + w).width > width) { out.push(line); line = '' }
    while (x.measureText(w).width > width) { // one very long word
      let n = w.length - 1
      while (n > 1 && x.measureText(w.slice(0, n)).width > width) n--
      out.push(w.slice(0, n)); w = w.slice(n)
    }
    line = line ? line + ' ' + w : w
  }
  out.push(line)
  return out.length > max ? [...out.slice(0, max - 1), out[max - 1] + '…'] : out
}
// Largest size at which the text fits its box
function fit(x, text, width, height, big, small, weight = 800) {
  for (let s = big; ; s -= 4) {
    x.font = `${weight} ${s}px ${FONT}`
    const l = lines(x, text, width, 99)
    if (l.length * s * 1.1 <= height || s <= small) return { s, l: lines(x, text, width, Math.max(1, Math.floor(height / (s * 1.1)))) }
  }
}
function write(x, { s, l }, left, top, align = 'left') {
  x.textAlign = align; x.textBaseline = 'top'
  l.forEach((t, i) => x.fillText(t, left, top + i * s * 1.1))
}

function screen(floor, id, h, label) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024; canvas.height = h
  canvas.className = 'flat'; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', label)
  const x = canvas.getContext('2d'), section = document.getElementById(id)
  let run = 0
  return function play(paint, ms) {
    cancelAnimationFrame(run)
    if (!used[floor]) { used[floor] = canvas; section.querySelector('.flat').replaceWith(canvas) }
    const t0 = performance.now()
    const step = now => {
      const t = calm.matches ? 1 : Math.min(1, Math.max(0, (now - t0) / ms))
      x.save(); paint(x, t); x.restore()
      tell(floor, canvas)
      if (t < 1) run = requestAnimationFrame(step)
    }
    step(t0)
    // On a phone the words can cover the room: bring the screen back into view
    if (matchMedia('(max-width:60em)').matches) {
      document.activeElement?.blur()
      const top = document.documentElement.classList.contains('ready') ? section.querySelector('.panel').getBoundingClientRect().top - innerHeight * .42 : canvas.getBoundingClientRect().top - 80
      setTimeout(() => scrollBy({ top }), 60)
    }
  }
}

// Floor 3: a wish goes on the wall
{
  const form = document.getElementById('wish'), said = form.querySelector('[role=status]')
  const play = screen(3, 'harifmoments', 576, 'A wall of wedding wishes with yours in the middle')
  const spots = [[148, 100, -4], [876, 96, 3], [146, 272, 3], [878, 268, -3], [150, 445, -2], [874, 440, 3]]
  const paper = ['#f6dfe0', '#fdf3e2', '#e3ecdf', '#fdf3e2', '#e2e8f3', '#f6dfe0']
  const wall = ['መልካም ጋብቻ!', 'Dance until the lights go out', 'May the house be full']
  const card = (x, text, cx, cy, w, h, deg, color, big) => {
    x.save(); x.translate(cx, cy); x.rotate(deg * Math.PI / 180)
    x.shadowColor = 'rgb(0 0 0/.45)'; x.shadowBlur = 24; x.shadowOffsetY = 10
    x.fillStyle = color; x.fillRect(-w / 2, -h / 2, w, h)
    x.shadowColor = 'transparent'; x.fillStyle = '#3a1020'
    const f = fit(x, text, w - 48, h - 40, big, 24, 700)
    write(x, f, 0, -f.l.length * f.s * 1.1 / 2 + f.s * .06, 'center')
    x.restore()
  }
  form.addEventListener('submit', e => {
    e.preventDefault()
    const text = form.elements.text.value.trim()
    if (!text) { said.textContent = 'Write a few words first.'; form.elements.text.focus(); return }
    const older = wall.slice(0, 6)
    wall.unshift(text)
    play((x, t) => {
      const g = x.createLinearGradient(0, 0, 1024, 576)
      g.addColorStop(0, '#4c1023'); g.addColorStop(1, '#1d0a14')
      x.fillStyle = g; x.fillRect(0, 0, 1024, 576)
      older.forEach((w, i) => card(x, w, ...spots[i].slice(0, 2), 256, 138, spots[i][2], paper[i], 34))
      const k = 1.5 - .5 * ease(t)
      x.globalAlpha = Math.min(1, t * 3)
      x.translate(512, 230); x.scale(k, k)
      card(x, text, 0, 0, 430, 260, -2, '#ffd98a', 76)
    }, 450)
    form.elements.text.value = ''
    said.textContent = 'Your wish is on the wall.'
  })
}

// Floor 2: a name and a trade become a site
{
  const form = document.getElementById('site'), said = form.querySelector('[role=status]')
  const play = screen(2, 'gojoline', 640, 'A small website made for the business you named')
  const trades = {
    cafe: { line: 'Buna, macchiato and breakfast', act: 'See the menu', bg: '#fff6ec', ink: '#2b1a12', main: '#c2410c', art: '#f3c99f' },
    salon: { line: 'Braids, colour and henna', act: 'Book a chair', bg: '#fbf1f6', ink: '#2c1323', main: '#9d2463', art: '#ecbcd3' },
    shop: { line: 'Everything for the house', act: 'Order today', bg: '#eff6f1', ink: '#10281c', main: '#176443', art: '#b5d8c3' },
  }
  const disc = (x, cx, cy, r) => { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill() }
  const art = {
    cafe(x, c) { // cup, saucer, steam
      x.fillStyle = '#fff'; x.beginPath(); x.ellipse(0, 130, 150, 26, 0, 0, 7); x.fill()
      x.lineWidth = 22; x.strokeStyle = '#fff'; x.beginPath(); x.arc(98, 34, 42, -1.4, 1.5); x.stroke()
      x.beginPath(); x.moveTo(-105, -30); x.lineTo(105, -30); x.quadraticCurveTo(95, 125, 0, 125); x.quadraticCurveTo(-95, 125, -105, -30); x.fill()
      x.fillStyle = c.ink; x.beginPath(); x.ellipse(0, -30, 105, 24, 0, 0, 7); x.fill()
      x.strokeStyle = c.main; x.lineWidth = 10; x.lineCap = 'round'
      for (const d of [-40, 0, 40]) { x.beginPath(); x.moveTo(d, -75); x.bezierCurveTo(d - 24, -105, d + 24, -125, d, -160); x.stroke() }
    },
    salon(x, c) { // mirror and comb
      x.fillStyle = c.main; disc(x, -20, -30, 128); x.fillStyle = '#fff'; disc(x, -20, -30, 108)
      x.fillStyle = c.main; x.fillRect(-36, 90, 32, 80)
      x.fillStyle = c.ink; x.fillRect(120, -120, 26, 270); for (let i = 0; i < 12; i++) x.fillRect(84, -112 + i * 21, 40, 9)
    },
    shop(x, c) { // shelves
      x.fillStyle = c.ink; for (const y of [-40, 60, 160]) x.fillRect(-160, y, 320, 12)
      const tones = [c.main, '#fff', '#e9b949', c.ink]
      for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const h = 48 + (i * 7 + r * 11) % 34; x.fillStyle = tones[(i + r) % 4]; x.fillRect(-145 + i * 76, -40 + r * 100 - h, 56, h) }
    },
  }
  form.addEventListener('submit', e => {
    e.preventDefault()
    const name = form.elements.text.value.trim(), kind = form.elements.kind.value, c = trades[kind]
    if (!name) { said.textContent = 'Give the business a name first.'; form.elements.text.focus(); return }
    play((x, t) => {
      const part = (i, f) => { const p = ease(Math.min(1, Math.max(0, t * 4 - i * .75))); if (p) { x.save(); x.globalAlpha = p; x.translate(0, (1 - p) * 40); f(); x.restore() } }
      x.fillStyle = c.bg; x.fillRect(0, 0, 1024, 640)
      part(0, () => { x.fillStyle = c.main; x.fillRect(0, 0, 1024, 26) })
      part(1, () => { x.fillStyle = c.ink; write(x, fit(x, name, 500, 230, 92, 40), 56, 82) })
      part(2, () => { x.fillStyle = c.ink; write(x, fit(x, c.line, 480, 110, 42, 30, 500), 56, 330) })
      part(3, () => { x.fillStyle = c.main; x.fillRect(56, 452, 300, 84); x.fillStyle = '#fff'; x.font = `700 36px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c.act, 206, 496) })
      part(2.5, () => { x.fillStyle = c.art; x.fillRect(600, 26, 424, 614); x.translate(812, 320); art[kind](x, c) })
    }, 1100)
    said.textContent = `${name} is open.`
  })
}

// Floor 1: vote with the coffee circle
{
  const form = document.getElementById('poll'), said = form.querySelector('[role=status]'), opts = [...form.querySelectorAll('button')]
  const play = screen(1, 'afridea', 640, 'Poll result: which kitfo is best')
  const room = [2, 2, 1] // the five people sitting in the room
  let shown = [0, 0, 0]
  opts.forEach((b, i) => b.addEventListener('click', () => {
    opts.forEach(o => o.setAttribute('aria-pressed', o === b))
    const votes = room.map((v, j) => v + (i === j)), from = shown
    play((x, t) => {
      shown = votes.map((v, j) => from[j] + (v - from[j]) * ease(t))
      x.fillStyle = '#1a120c'; x.fillRect(0, 0, 1024, 640)
      x.fillStyle = '#fff'; x.font = `800 62px ${FONT}`; x.textAlign = 'left'; x.textBaseline = 'top'; x.fillText('Which kitfo is best?', 56, 54)
      opts.forEach((o, j) => {
        const y = 170 + j * 142
        x.fillStyle = '#ffffff1f'; x.fillRect(56, y, 912, 116)
        x.fillStyle = i === j ? '#f97316' : '#7d5233'; x.fillRect(56, y, 912 * shown[j] / 6, 116)
        x.fillStyle = i === j && shown[j] > 2 ? '#1a120c' : '#fff'; x.textBaseline = 'middle'
        x.font = `700 46px ${FONT}`; x.textAlign = 'left'; x.fillText(o.textContent, 84, y + 61)
        x.fillStyle = '#fff'; x.textAlign = 'right'; x.fillText(votes[j], 936, y + 61)
      })
    }, 700)
    said.textContent = `${b.textContent} has ${votes[i]} of 6 votes: yours, and the five people at the coffee.`
  }))
}
