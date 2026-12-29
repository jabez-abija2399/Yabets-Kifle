// The building, drawn from code: no model files to download.
// Everything that never moves is merged, so the whole block costs a handful of draw calls.
import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import qr from './qr.js'

export const H = 2.7, W = 7, D = 4.2, FLOORS = 4
const OPEN = 2.12 // height of a shop opening
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(77)

const c = new T.Color(), q = new T.Quaternion(), e = new T.Euler(), m4 = new T.Matrix4(), v1 = new T.Vector3(), v2 = new T.Vector3()
const UP = new T.Vector3(0, 1, 0)

class Bucket {
  geos = []
  put(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    m4.compose(v1.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), v2.set(1, 1, 1))
    return this.raw(g.applyMatrix4(m4), color)
  }
  raw(g, color) {
    if (g.index) g = g.toNonIndexed()
    g.deleteAttribute('uv')
    if (color !== null) {
      c.set(color)
      const n = g.attributes.position.count, a = new Float32Array(n * 3)
      for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3)
      g.setAttribute('color', new T.BufferAttribute(a, 3))
    }
    this.geos.push(g)
    return this
  }
  box(w, h, d, color, x, y, z, rx, ry, rz) { return this.put(new T.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz) }
  cyl(r1, r2, h, color, x, y, z, rx, ry, rz, n = 14) { return this.put(new T.CylinderGeometry(r1, r2, h, n), color, x, y, z, rx, ry, rz) }
  ball(r, color, x, y, z, n = 14) { return this.put(new T.SphereGeometry(r, n, Math.ceil(n * .7)), color, x, y, z) }
  pole(a, b, r, color, n = 7) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), dir = B.clone().sub(A), len = dir.length()
    const g = new T.CylinderGeometry(r * .8, r, len, n)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP, dir.normalize())).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2)
    return this.raw(g, color)
  }
  lathe(pts, color, x, y, z, n = 28) { return this.put(new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n), color, x, y, z) }
  // Flat panel that darkens towards its edges, standing in for soft indoor shade
  shade(w, h, color, x, y, z, rx = 0, ry = 0, rz = 0, reach = .8, dark = .55) {
    const g = new T.PlaneGeometry(w, h, 24, 14).toNonIndexed(), p = g.attributes.position, a = new Float32Array(p.count * 3)
    c.set(color)
    for (let i = 0; i < p.count; i++) {
      const dx = w / 2 - Math.abs(p.getX(i)), dy = h / 2 - Math.abs(p.getY(i))
      const f = t => dark + (1 - dark) * Math.pow(Math.min(1, Math.max(0, t) / reach), .6)
      const k = f(dx) * f(dy)
      a.set([c.r * k, c.g * k, c.b * k], i * 3)
    }
    g.setAttribute('color', new T.BufferAttribute(a, 3))
    m4.compose(v1.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz)), v2.set(1, 1, 1))
    return this.raw(g.applyMatrix4(m4), null)
  }
  // A guest: simple enough to read as a person at thumbnail size
  person(x, y, z, cloth, skin = '#6b4128', s = 1, sit = false) {
    const h = sit ? .42 : .72
    this.cyl(.1 * s, .19 * s, h * s, cloth, x, y + h * s / 2, z)
    this.ball(.12 * s, cloth, x, y + h * s, z)
    this.ball(.115 * s, skin, x, y + (h + .2) * s, z)
    this.put(new T.SphereGeometry(.122 * s, 12, 8, 0, 6.3, 0, 1.5), '#1b1412', x, y + (h + .215) * s, z, -.25)
    return this
  }
  mesh(mat, cast = true) {
    const m = new T.Mesh(mergeGeometries(this.geos), mat)
    m.castShadow = cast; m.receiveShadow = true
    return m
  }
}

const roundRect = (w, d, r) => {
  const s = new T.Shape(), x = w / 2, y = d / 2
  s.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0).lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2)
  s.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI).lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5)
  return s
}
const slab = (w, d, h, r) => new T.ExtrudeGeometry(roundRect(w, d, r), { depth: h, bevelEnabled: false, curveSegments: 10 }).rotateX(-Math.PI / 2)
const bubble = (w, h, r, tail) => {
  const s = roundRect(w, h, r); const p = s.getPoints(8)
  const g = new T.ExtrudeGeometry(new T.Shape(p), { depth: .06, bevelEnabled: false })
  const t = new T.ExtrudeGeometry(new T.Shape([new T.Vector2(tail, -h / 2 + .02), new T.Vector2(tail + .16, -h / 2 + .02), new T.Vector2(tail + .02, -h / 2 - .16)]), { depth: .06, bevelEnabled: false })
  return mergeGeometries([g, t])
}

const CONCRETE = '#b9bcb6', CONCRETE_D = '#9a9f9b', WOOD = '#c69a63', WOOD_D = '#a87c49', STEEL = '#8b4a2f'
// Index = floor number. Shutter paint, back wall, side wall, floor tile
export const PAINT = [
  { shutter: '#1f74c4', wall: '#2a5f94', side: '#3d78b0', tile: '#8fa3b3', name: 'MUNICH TECH EXPO', sign: '#0b3f7d', ink: '#ffffff' },
  { shutter: '#f0b323', wall: '#2f7d68', side: '#3f937b', tile: '#c9a06b', name: 'AFRIDEA', sign: '#f0b323', ink: '#1c1a12' },
  { shutter: '#f0623a', wall: '#f0c9a8', side: '#f5d9c0', tile: '#b98d6c', name: 'GOJOLINE', sign: '#fff6ec', ink: '#d8431b' },
  { shutter: '#8c2440', wall: '#7a2038', side: '#94304a', tile: '#caa68c', name: 'HARIFMOMENTS', sign: '#5d1427', ink: '#ffd98a' },
]

function furnish(b, k) {
  const y = k * H + .13
  if (k === 3) { // A wedding: screen, cake, code stand, photos on a string
    b.box(4.9, .1, 1.2, '#e9d9c4', .1, y + .05, -1.35)
    b.cyl(.56, .68, .72, '#fbf3ea', 2.72, y + .36, .2, 0, 0, 0, 24)
    b.cyl(.34, .34, .2, '#ffffff', 2.72, y + .82, .2).cyl(.24, .24, .18, '#f6dfe0', 2.72, y + 1.01, .2).cyl(.14, .14, .16, '#ffffff', 2.72, y + 1.18, .2)
    b.ball(.06, '#c8912f', 2.72, y + 1.3, .2)
    b.pole([-2.75, y, .95], [-2.75, y + .8, .95], .03, '#c8912f').cyl(.2, .22, .04, '#c8912f', -2.75, y + .02, .95)
    b.person(1.2, y + .1, -.95, '#ffffff', '#7a4b30', 1.15).person(1.68, y + .1, -.95, '#3d4a66', '#6b4128', 1.2)
    b.person(.35, y, 1.05, '#d9973a', '#7a4b30', .95).person(-2.1, y, 1.2, '#c95f7b', '#6b4128').person(-.15, y, 1.5, '#5b8a5a', '#7a4b30', .8)
    for (const [A, B, n, sag] of [[[.95, y + 2.12, -1.8], [3.3, y + 2.2, -.2], 5, .22], [[-3.3, y + 2.1, .2], [-2.55, y + 2.1, -1.85], 3, .15]]) {
      const at = t => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - Math.sin(t * Math.PI) * sag, A[2] + (B[2] - A[2]) * t]
      for (let i = 0; i < 10; i++) b.pole(at(i / 10), at((i + 1) / 10), .009, '#f2e2c0', 4)
      for (let i = 0; i < n; i++) {
        const [px, py, pz] = at((i + .5) / n), r = (rnd() - .5) * .25
        b.box(.3, .36, .015, '#fffdf8', px, py - .2, pz, 0, 0, r)
        b.box(.24, .23, .02, ['#d98b6a', '#44607a', '#6c8f63', '#c85f74', '#e2b14d'][i % 5], px, py - .17, pz + .004, 0, 0, r)
      }
    }
  }
  if (k === 2) { // The gojo itself, half drawn on a phone, half standing in the room
    const x = 2.05, z = -.25
    b.cyl(.72, .74, .72, '#c98d5c', x, y + .36, z, 0, 0, 0, 30)
    for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; b.pole([x + Math.cos(a) * .755, y, z + Math.sin(a) * .755], [x + Math.cos(a) * .74, y + .74, z + Math.sin(a) * .74], .022, '#96623a', 5) }
    b.lathe([[1.08, .62], [.98, .74], [.72, .98], [.4, 1.32], [.12, 1.66], [0, 1.72]], '#d6b06a', x, y, z, 26)
    b.lathe([[1.1, .6], [1.02, .69], [.76, .93]], '#b98f4b', x, y, z, 26)
    b.cyl(.05, .09, .2, '#7a4a2a', x, y + 1.76, z)
    b.box(.36, .58, .05, '#5b321d', x - .1, y + .29, z + .75, 0, -.12)
    b.put(bubble(1.15, .42, .12, -.35), '#1b1b1b', -2.45, y + 1.62, .35, 0, .25)
    b.box(.72, .045, .02, '#ffffff', -2.5, y + 1.68, .44, 0, .25).box(.46, .045, .02, '#ffffff', -2.62, y + 1.56, .47, 0, .25)
    b.person(-2.65, y, .3, '#f7f4ee', '#6b4128', 1.05)
    const dx = -1.75, dz = 1.2
    b.box(1.1, .07, .55, WOOD, dx, y + .5, dz)
    for (const lx of [-.45, .45]) for (const lz of [-.2, .2]) b.pole([dx + lx, y, dz + lz], [dx + lx, y + .48, dz + lz], .03, WOOD_D)
    b.box(.46, .03, .3, '#30363b', dx, y + .55, dz + .05).box(.46, .28, .03, '#30363b', dx, y + .69, dz - .1, -.25)
    b.cyl(.05, .04, .09, '#ffffff', dx + .38, y + .58, dz + .1)
  }
  if (k === 1) { // A coffee circle, everybody talking
    const x = 1.5, z = .3
    b.cyl(1.55, 1.55, .02, '#7fae5b', x, y + .01, z, 0, 0, 0, 40)
    b.box(.72, .2, .46, '#7a4a2a', x, y + .15, z)
    b.lathe([[0, 0], [.1, .01], [.17, .07], [.185, .15], [.14, .24], [.07, .31], [.045, .37], [.04, .47], [.065, .52]], '#1f1714', x - .12, y + .25, z, 20)
    b.pole([x - .0, y + .42, z], [x + .16, y + .62, z], .022, '#1f1714')
    for (let i = 0; i < 4; i++) b.cyl(.045, .03, .06, '#ffffff', x + .1 + (i % 2) * .13, y + .28, z - .1 + (i >> 1) * .16)
    const cloth = ['#f7f4ee', '#d9543a', '#3a6ea5', '#f7f4ee', '#e2a53a', '#54407a'], talk = ['#ffffff', '#f97316', '#ffffff', '#ffd98a', '#ffffff', '#f97316']
    ;[[-1.35, .55], [-.95, -.65], [.2, -1.1], [1.2, -.45], [1.4, .7]].forEach(([dx, dz], i) => {
      b.cyl(.2, .16, .24, WOOD_D, x + dx, y + .12, z + dz)
      b.person(x + dx, y + .2, z + dz, cloth[i], i % 2 ? '#5b3622' : '#7a4b30', 1, true)
      b.put(bubble(.46 + (i % 3) * .1, .26, .08, -.1), talk[i], x + dx + .1, y + 1.3 + (i % 2) * .22, z + dz, 0, (i % 2 ? -1 : 1) * .12)
    })
  }
  if (k === 0) { // A conference hall
    b.box(4.4, .22, 1.15, '#1d2b3a', -.3, y + .11, -1.4)
    b.box(.46, .72, .34, '#dfe7ee', 1.75, y + .58, -1.05, 0, -.3).person(1.78, y + .22, -1.35, '#1d2230', '#6b4128')
    for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) {
      const x = -2.5 + i * .58, z = -.25 + r * .72
      if (i === 4) continue
      b.box(.34, .05, .32, '#24507e', x, y + .27, z).box(.34, .34, .04, '#2f669e', x, y + .46, z + .17).box(.03, .27, .28, '#8995a0', x - .14, y + .13, z).box(.03, .27, .28, '#8995a0', x + .14, y + .13, z)
      if ((i * 5 + r * 3) % 4 < 2 && r < 2) b.person(x, y + .27, z - .02, ['#f7f4ee', '#30557a', '#c9553d', '#5a6670', '#d8a63a'][(i + r * 2) % 5], i % 2 ? '#5b3622' : '#e0b08c', .92, true)
    }
    for (const x of [-2.95, 2.95]) b.box(.5, 1.7, .03, '#11a7e0', x, y + 1.05, -1.7).box(.32, .06, .035, '#ffffff', x, y + 1.6, -1.7).box(.32, .06, .035, '#ffffff', x, y + 1.46, -1.7)
  }
}

export function build(textures, signFont) {
  const world = new T.Group()
  const solid = new T.MeshStandardMaterial({ vertexColors: true, roughness: .88, side: T.DoubleSide })
  const rooms = []

  const s = new Bucket()
  // City block
  s.put(slab(14.4, 13.4, .5, 1.1), '#8d918e', 2.1, -.62, .9)
  s.put(slab(14.2, 13.2, .1, 1.05), '#c9c6ba', 2.1, -.12, .9)
  s.box(14.2, .1, 2.7, '#565c62', 2.1, -.03, 5.05)
  for (let i = 0; i < 23; i++) s.box(.6, .14, .16, i % 2 ? '#f4f4f0' : '#23292e', -4.5 + i * .6, .02, 3.62)
  for (let i = 0; i < 7; i++) s.box(.95, .01, .09, '#f4f4f0', -4.1 + i * 2.1, .026, 5.05)

  // Frame: slabs, columns, block walls
  for (let k = 0; k <= FLOORS; k++) s.box(W + .5, .26, D + .5, CONCRETE, 0, k * H, 0)
  for (let k = 0; k < FLOORS; k++) {
    const y = k * H + H / 2
    for (const x of [-W / 2, W / 2]) for (const z of [-D / 2 + .1, D / 2 - .02]) s.box(.3, H - .26, .3, CONCRETE_D, x, y, z)
    s.box(W, .34, .3, CONCRETE_D, 0, (k + 1) * H - .3, D / 2 - .06)
    // Side and back in hollow block, some of it still unpainted
    for (const side of [-1, 1]) for (let r = 0; r < 8; r++) for (let j = 0; j < 7; j++) {
      const off = (r % 2) * .28, w = .54, z = -D / 2 + .52 + j * .56 + off
      if (z > D / 2 - .3) continue
      const paint = PAINT[k].side, bare = r > 4 + Math.sin(j * 1.7 + k) * 1.6 && k > 1
      c.set(bare ? '#a8a49a' : paint).offsetHSL(0, 0, (rnd() - .5) * .035)
      s.box(.2, .285, w, '#' + c.getHexString(), side * (W / 2 + .02), k * H + .29 + r * .305, z)
    }
    s.box(W - .2, H - .26, .16, '#a8a49a', 0, y, -D / 2 + .02)
  }
  // Balcony rail on the back edge of each slab and drain pipes
  s.pole([-W / 2 - .2, 0, D / 2 + .1], [-W / 2 - .2, FLOORS * H, D / 2 + .1], .055, '#4b6f8f', 10)

  // Roof: steel left standing, blocks, mixer, water tank, dish
  const ry = FLOORS * H + .13
  for (const x of [-W / 2, -W / 6, W / 6, W / 2]) for (const z of [-D / 2 + .1, D / 2 - .02]) {
    const h = .35 + rnd() * .35
    s.box(.32, h, .32, CONCRETE_D, x, ry + h / 2, z)
    for (const [a, d] of [[-.1, -.1], [.1, -.1], [-.1, .1], [.1, .1]]) s.pole([x + a, ry, z + d], [x + a + (rnd() - .5) * .16, ry + 1.35 + rnd() * .45, z + d + (rnd() - .5) * .16], .02, STEEL, 5)
    for (const t of [.55, .8, 1.05]) s.box(.24, .02, .24, STEEL, x, ry + t, z)
  }
  for (let i = 0; i < 16; i++) s.box(.5, .24, .24, i % 3 ? '#a8a49a' : '#b7b2a6', -2.2 + (i % 4) * .53, ry + .12 + Math.floor(i / 8) * .25, -.9 + (Math.floor(i / 4) % 2) * .27)
  s.cyl(.62, .66, 1.15, '#20262b', 2.2, ry + .95, -.95, 0, 0, 0, 24).cyl(.2, .62, .22, '#20262b', 2.2, ry + 1.63, -.95, 0, 0, 0, 24)
  for (let i = 0; i < 4; i++) s.cyl(.67, .67, .04, '#2c343a', 2.2, ry + .55 + i * .27, -.95, 0, 0, 0, 24)
  for (const [a, d] of [[-.45, -.45], [.45, -.45], [-.45, .45], [.45, .45]]) s.box(.09, .4, .09, STEEL, 2.2 + a, ry + .2, -.95 + d)
  s.cyl(.42, .3, .5, '#e0a11e', -.1, ry + .72, .75, .5, 0, .5).cyl(.24, .42, .3, '#c98a12', .06, ry + 1.02, .95, .5, 0, .5)
  s.pole([-.45, ry, .5], [-.1, ry + .6, .7], .035, '#30363b').pole([.25, ry, .5], [-.05, ry + .6, .7], .035, '#30363b').cyl(.17, .17, .06, '#20262b', -.42, ry + .17, .95, 0, 0, 1.57)
  s.put(new T.ConeGeometry(.62, .36, 18), '#c9b48a', 1.15, ry + .18, .9)
  s.put(new T.SphereGeometry(.75, 22, 6, 0, 6.3, 0, .72), '#e8ebea', -2.75, ry + 1.35, 1.35, 4.1, 0, .35).pole([-2.8, ry, .75], [-2.8, ry + .95, .75], .035, '#7d868b').pole([-2.8, ry + .95, .75], [-2.72, ry + 1.22, 1.2], .018, '#7d868b').ball(.05, '#30363b', -2.72, ry + 1.22, 1.2)

  // Eucalyptus scaffold on the right side and round the next floor
  const E = () => ['#c69a63', '#b98a53', '#d2aa75', '#a87c49'][Math.floor(rnd() * 4)], j = () => (rnd() - .5) * .14
  const X0 = W / 2 + .5, X1 = W / 2 + 1.45, top = FLOORS * H + 2.6
  for (const z of [-2.2, -.95, .35, 1.75]) for (const x of [X0, X1]) {
    s.pole([x + j(), 0, z + j()], [x + j(), top * .56 + j() * 4, z + j()], .062, E())
    s.pole([x + j(), top * .5, z + .07], [x + j(), top + rnd() * .8, z + j()], .055, E())
  }
  for (let y = 1.35; y < top; y += 1.35) {
    for (const x of [X0, X1]) s.pole([x + .07, y + j(), -2.7 + j()], [x + .07, y + j(), 2.25 + j() * 2], .045, E())
    for (const z of [-2.2, -.95, .35, 1.75]) s.pole([X0 - .25, y + .06, z + .08], [X1 + .3, y + .06 + j(), z + .08], .04, E())
  }
  for (let k = 0; k < FLOORS; k++) {
    const y = k * H + .1, f = k % 2 ? 1 : -1
    for (let n = 0; n < 4; n++) s.box(.2, .04, 4.4, n % 2 ? WOOD : WOOD_D, X0 + .16 + n * .215, y + H / 2, 0, f * .56, 0, 0)
  }
  for (const x of [-3.7, -1.3, 1.2, 3.6]) s.pole([x + j(), ry - .1, -D / 2 - .35], [x + j(), top + .1 + rnd() * .5, -D / 2 - .35 + j()], .055, E())
  for (const y of [ry + 1.1, ry + 2.2]) s.pole([-4.1, y + j(), -D / 2 - .3], [X1 + .2, y + j(), -D / 2 - .3], .045, E())

  // Street: jacaranda, lamp and its wires, corner kiosk, blocks and sand
  const tx = 6.3, tz = -3.5
  s.pole([tx, 0, tz], [tx + .15, 1.9, tz], .17, '#6d5444').pole([tx + .1, 1.6, tz], [tx - .75, 2.9, tz + .3], .09, '#6d5444').pole([tx + .12, 1.7, tz], [tx + .95, 3.0, tz - .2], .09, '#6d5444')
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, r = .35 + (i % 5) * .24, r2 = .42 + rnd() * .3
    s.put(new T.IcosahedronGeometry(r2, 1), ['#8d6cc4', '#a486d6', '#7a59b3', '#b79be2'][i % 4], tx + Math.cos(a) * r, 3.05 + (rnd() - .35) * 1.1, tz + Math.sin(a) * r)
  }
  for (let i = 0; i < 34; i++) s.cyl(.05, .05, .012, i % 2 ? '#8d6cc4' : '#a486d6', tx + (rnd() - .5) * 2.6, .0 - .01, tz + (rnd() - .4) * 2.6, 0, 0, 0, 6)
  s.pole([8.5, 0, 3.1], [8.5, 6.2, 3.1], .1, '#8a7a66').box(1.5, .09, .09, '#8a7a66', 8.5, 5.7, 3.1)
  for (const [ex, ey, ez, ax] of [[3.7, 5.3, 2.2, 7.9], [3.7, 5.15, 2.2, 8.5], [3.7, 7.9, 2.2, 9.1]]) {
    let p = [ax, 5.75, 3.1]
    for (let i = 1; i <= 10; i++) { const t = i / 10, n = [ax + (ex - ax) * t, 5.75 + (ey - 5.75) * t - Math.sin(t * Math.PI) * .35, 3.1 + (ez - 3.1) * t]; s.pole(p, n, .014, '#23292e', 4); p = n }
  }
  s.box(1.5, 1.5, 1.2, '#2f9a97', 6.75, .72, .2).box(1.75, .07, 1.7, '#e9eeee', 6.75, 1.55, .35, .12).box(1.1, .62, .03, '#1d2b33', 6.75, 1, .81).box(1.3, .07, .34, WOOD, 6.75, .64, .93)
  for (let i = 0; i < 7; i++) s.box(.1, .16 + (i % 3) * .05, .1, ['#e2543a', '#f0b323', '#ffffff', '#3a8f55'][i % 4], 6.3 + i * .15, .76, .92)
  for (let i = 0; i < 12; i++) s.box(.5, .23, .24, i % 3 ? '#a8a49a' : '#b7b2a6', 4.9 + (i % 3) * .53, .1 + Math.floor(i / 6) * .24, -4.4 + (Math.floor(i / 3) % 2) * .27)
  s.put(new T.ConeGeometry(.95, .55, 22), '#c9b48a', 8.1, .2, 1.6)
  s.person(7.7, -.02, 2.7, '#d9543a').person(5.2, -.02, 2.6, '#f7f4ee', '#7a4b30').person(5.6, -.02, 2.75, '#3a6ea5', '#5b3622')
  world.add(s.mesh(solid))

  // Rooms, each with its own lamp level
  for (let k = 0; k < FLOORS; k++) {
    const mat = solid.clone(), glow = { value: 0 }
    mat.onBeforeCompile = sh => {
      sh.uniforms.uGlow = glow
      sh.fragmentShader = 'uniform float uGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * vec3(1., .84, .62) * uGlow;')
    }
    const b = new Bucket(), p = PAINT[k], y0 = k * H + .135, h = H - .27
    b.shade(W - .3, h, p.wall, 0, y0 + h / 2, -D / 2 + .11)
    b.shade(D - .2, h, p.side, -W / 2 + .13, y0 + h / 2, -.02, 0, Math.PI / 2)
    b.shade(D - .2, h, p.side, W / 2 - .13, y0 + h / 2, -.02, 0, -Math.PI / 2)
    b.shade(W - .3, D, p.tile, 0, y0, 0, -Math.PI / 2, 0, 0, 1, .6)
    b.shade(W - .3, D, '#e4e2da', 0, y0 + h - .005, 0, Math.PI / 2, 0, 0, 1, .6)
    furnish(b, k)
    // Screen frame
    const sx = [-.3, -1.6, -.95, -.75][k], sh = 1.76, sw = k === 3 ? sh * 16 / 9 : sh * 1.6, sy = y0 + (k === 0 ? 1.24 : 1.12)
    b.box(sw + .12, sh + .12, .08, '#14181b', sx, sy, -D / 2 + .24)
    const mesh = b.mesh(mat)
    world.add(mesh)
    const screen = new T.Mesh(new T.PlaneGeometry(sw, sh), new T.MeshBasicMaterial({ map: textures[k], toneMapped: false }))
    screen.position.set(sx, sy, -D / 2 + .285)
    world.add(screen)

    // Painted sign on the beam
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 64
    const x = cv.getContext('2d'); x.fillStyle = p.sign; x.fillRect(0, 0, 1024, 64); x.fillStyle = p.ink
    x.font = `800 44px ${signFont}`; x.fontStretch = 'expanded'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.letterSpacing = '3px'; x.fillText(p.name, 24, 35)
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8
    const sign = new T.Mesh(new T.PlaneGeometry(W - .3, (W - .3) / 16), new T.MeshStandardMaterial({ map: tex, roughness: .7 }))
    sign.position.set(0, (k + 1) * H - .24, D / 2 + .27); world.add(sign)
    const back = new T.Mesh(new T.BoxGeometry(W - .22, .47, .16), new T.MeshStandardMaterial({ color: p.sign, roughness: .8 }))
    back.position.set(0, (k + 1) * H - .24, D / 2 + .18); back.castShadow = true; world.add(back)

    // Roll-up shutter: slats appear from behind the sign
    const N = 16, sl = OPEN / N, slat = new T.CylinderGeometry(sl * .6, sl * .6, W - .34, 10).scale(.55, 1, 1).rotateZ(Math.PI / 2).rotateX(Math.PI / 2)
    const shutter = new T.InstancedMesh(slat, new T.MeshStandardMaterial({ color: p.shutter, roughness: .55, metalness: .15, side: T.DoubleSide }), N + 1)
    shutter.castShadow = shutter.receiveShadow = true; shutter.frustumCulled = false
    world.add(shutter)
    const topY = (k + 1) * H - .4
    rooms.push({
      glow, box: new T.Box3(new T.Vector3(-W / 2, k * H, -D / 2), new T.Vector3(W / 2, (k + 1) * H, D / 2 + .3)), screen: new T.Vector3(sx, sy, -D / 2 + .285),
      setShutter(drop) {
        const len = drop * OPEN, n = Math.min(N + 1, Math.ceil(len / sl) + 1)
        for (let i = 0; i < n; i++) shutter.setMatrixAt(i, m4.makeTranslation(0, Math.min(topY + sl, topY - len + (i + .5) * sl), D / 2 + .12))
        shutter.count = n; shutter.instanceMatrix.needsUpdate = true
      },
    })
  }

  // Code on the stand in the wedding room, readable by a phone
  const n = qr.length, qc = document.createElement('canvas'); qc.width = qc.height = (n + 6) * 8
  const g = qc.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, qc.width, qc.height); g.fillStyle = '#1c1210'
  qr.forEach((r, y) => [...r].forEach((v, x) => v === '1' && g.fillRect((x + 3) * 8, (y + 3) * 8, 8, 8)))
  const qt = new T.CanvasTexture(qc); qt.colorSpace = T.SRGBColorSpace; qt.anisotropy = 8
  const code = new T.Mesh(new T.BoxGeometry(.62, .62, .03), new T.MeshBasicMaterial({ map: qt, toneMapped: false }))
  code.position.set(-2.75, 3 * H + 1.2, .96); code.rotation.y = .12; world.add(code)

  // Minibus taxi
  const t = new Bucket(), TB = '#1763b0'
  t.box(2.5, .5, 1.05, TB, 0, .5, 0).box(2.3, .52, 1, '#f4f5f2', -.08, 1, 0).box(2.12, .06, .92, '#e3e6e3', -.08, 1.28, 0)
  t.box(.5, .34, 1.02, TB, 1.12, .5, 0).box(.05, .36, .86, '#1b2830', 1.08, 1.02, 0, 0, 0, .12)
  for (const z of [-.505, .505]) for (const x of [-.8, -.18, .5]) t.box(.52, .32, .02, '#1b2830', x, 1.03, z)
  for (const x of [-.78, .78]) for (const z of [-.5, .5]) t.cyl(.23, .23, .14, '#15191c', x, .24, z, 1.57, 0, 0, 18).cyl(.11, .11, .15, '#b9c0c4', x, .24, z, 1.57)
  t.box(.03, .1, .18, '#fff3c4', 1.38, .52, -.36).box(.03, .1, .18, '#fff3c4', 1.38, .52, .36).box(1.4, .04, .7, '#6b7378', -.2, 1.36, 0).box(.5, .22, .4, WOOD_D, -.4, 1.49, 0).box(.4, .16, .3, '#d9543a', .2, 1.46, .05)
  const taxi = t.mesh(solid); taxi.position.set(-3.4, .02, 4.55); world.add(taxi)

  // The next floor, still only a drawing
  const L = [], a = W / 2, z0 = -D / 2 + .1, z1 = D / 2 - .02, y0 = ry, y1 = ry + H
  for (const [x, z] of [[-a, z0], [a, z0], [-a, z1], [a, z1]]) L.push(x, y0, z, x, y1, z)
  for (const y of [y1, y1 + .26]) L.push(-a, y, z0, a, y, z0, a, y, z0, a, y, z1, a, y, z1, -a, y, z1, -a, y, z1, -a, y, z0)
  const lg = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(L, 3))
  const plan = new T.LineSegments(lg, new T.LineDashedMaterial({ color: '#ffd98a', dashSize: .2, gapSize: .13, transparent: true })); plan.computeLineDistances(); world.add(plan)

  // Bulbs strung across the roof for the evening
  const bulbs = new Bucket(), P = i => { const t = i / 14; return [-3.6 + t * 7.9, ry + 2.35 - Math.sin(t * Math.PI) * .55, D / 2 - .1 - t * .3] }
  for (let i = 0; i < 14; i++) bulbs.ball(.07, '#ffffff', ...P(i + .5), 8)
  const bulbMat = new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }); const bm = bulbs.mesh(bulbMat, false); world.add(bm)
  const wire = new Bucket(); for (let i = 0; i < 14; i++) wire.pole(P(i), P(i + 1), .012, '#23292e', 4)
  wire.pole([-3.6, ry, D / 2 - .1], [-3.6, ry + 2.5, D / 2 - .1], .05, WOOD).pole([4.3, ry - 1, D / 2 - .4], [4.3, ry + 2.5, D / 2 - .4], .05, WOOD)
  world.add(wire.mesh(solid))

  return { world, rooms, taxi, plan, bulbMat }
}
