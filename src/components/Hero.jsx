import { Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import * as THREE from 'three'
import { Canvas, useThree, useFrame } from '@react-three/fiber'
import { useGLTF, Environment } from '@react-three/drei'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const MODEL_URL = `${import.meta.env.BASE_URL}models/portfilter-v1.glb`
const BG_URL = `${import.meta.env.BASE_URL}models/background-v1.glb`
const TABLE_URL = `${import.meta.env.BASE_URL}models/meja-v1.glb`
const MUG_URL = `${import.meta.env.BASE_URL}models/cangkir-v1.glb`
const MUG2_URL = `${import.meta.env.BASE_URL}models/cangkir1-v1.glb`
const SCALES_URL = `${import.meta.env.BASE_URL}models/timbangan-v1.glb`
const FILTER_URL = `${import.meta.env.BASE_URL}models/filter-v1.glb`
const WEISS_URL = `${import.meta.env.BASE_URL}models/weiss-v1.glb`
const MILKCUP_URL = `${import.meta.env.BASE_URL}models/milkcup-v2.glb`
const DISTRIBUTION_URL = `${import.meta.env.BASE_URL}models/distribution-v3.glb`
const MINITABLE_URL = `${import.meta.env.BASE_URL}models/minitable-v1.glb`

const TAMP1_URL = `${import.meta.env.BASE_URL}models/tamp1-v4.glb`
const TAMP2_URL = `${import.meta.env.BASE_URL}models/tamp2-v5.glb`

const MILK_URL = `${import.meta.env.BASE_URL}models/milk/milk-v1.glb`
const LID1_MILK_URL = `${import.meta.env.BASE_URL}models/milk/tutup1-v1.glb`
const LID2_MILK_URL = `${import.meta.env.BASE_URL}models/milk/tutup2-v1.glb`

const JAR_URL = `${import.meta.env.BASE_URL}models/toples/bening-v1.glb`
const LID_URL = `${import.meta.env.BASE_URL}models/toples/tutup-v1.glb`
const VACUM_URL = `${import.meta.env.BASE_URL}models/toples/vacum-v1.glb`
const JAR_BUTTON_URL = `${import.meta.env.BASE_URL}models/toples/button-v1.glb`

const MACHINE_URL = `${import.meta.env.BASE_URL}models/mesin/mesin-v1.glb`
const MACHINE_PIPE_URL = `${import.meta.env.BASE_URL}models/mesin/pipe-v1.glb`
const MACHINE_BUTTON1_URL = `${import.meta.env.BASE_URL}models/mesin/button1-v1.glb`
const MACHINE_BUTTON2_URL = `${import.meta.env.BASE_URL}models/mesin/button2-v1.glb`
const MACHINE_BUTTON3_URL = `${import.meta.env.BASE_URL}models/mesin/button3-v1.glb`

const MACHINE2_URL = `${import.meta.env.BASE_URL}models/mesin2/mesin-v1 (1).glb`
const MACHINE2_FUNNEL_URL = `${import.meta.env.BASE_URL}models/mesin2/corong-v1.glb`
const MACHINE2_FUNNEL2_URL = `${import.meta.env.BASE_URL}models/mesin2/corong2-v1.glb`
const MACHINE2_LID_URL = `${import.meta.env.BASE_URL}models/mesin2/tutup-v1 (1).glb`
const MACHINE2_BUTTON1_URL = `${import.meta.env.BASE_URL}models/mesin2/buttonm1-v1.glb`
const MACHINE2_BUTTON2_URL = `${import.meta.env.BASE_URL}models/mesin2/buttonm2-v1.glb`
const MACHINE2_BUTTON3_URL = `${import.meta.env.BASE_URL}models/mesin2/buttonm3-v1.glb`

const COFFEE_URL = `${import.meta.env.BASE_URL}models/coffe-v1.glb`

const DEBUG_TABLE = false
const WOOD_MESH_NAME = ''

const FILTER_BASE_COLOR = '#7a7a78' // warna dasar (samakan dengan tepi besi)
const FILTER_DOT_COLOR = '#000000'
const FILTER_WHITE_THRESHOLD = 0.35 // kecerahan (linear) di atas ini dianggap "putih"
const FILTER_DOT_COUNT = 14 // makin besar = titik makin kecil dan rapat
const FILTER_DOT_RADIUS = 0.28 // 0-0.5

const PORTA_DOT_COUNT = 24 // makin besar = titik makin kecil dan rapat
const PORTA_THRESHOLD = 0.6 // lebih tinggi dari filter, supaya besi abu terang tidak ikut

const JAR2_GAP = 1.2 // jarak geser = lebar toples x angka ini (makin besar = makin jauh ke kiri)
const JAR2_Y = 0
const JAR2_Z = 0

const FRONT = new THREE.Vector3(0, 0.1, 1)
const UP = new THREE.Vector3(0, 1, 0) // sumbu putar untuk nengok kiri/kanan

const CAM = {
  desktop: {
    fitMargin: 1,
    lift: 0.6,
    forward: 0.4,
    rise: 0.3,
    targetLift: 0.35,
    duration: 1.4, // lama transisi mode (detik)
    maxYaw: 4, // sudut nengok maksimal (derajat)
  },
  mobile: {
    fitMargin: 1.15,
    lift: 0.5,
    forward: 0.6,
    rise: 0.3,
    targetLift: 0.4,
    duration: 1.4,
    maxYaw: 10, 
  },
}

const MOUSE_FULL_AT = 0.5 // 0.5 = mouse setengah jalan dari tengah ke tepi layar sudah rotasi maksimal (1 = baru maksimal di tepi)
const SWIPE_RANGE = 0.6 // geser sejauh 60% lebar layar = rotasi maksimal
const SWIPE_DIR = -1 // -1 = swipe ke kanan memutar kamera ke kiri (terasa seperti menyeret scene), 1 = kebalikannya
const SWIPE_RETURN = false // true = kamera kembali ke tengah saat jari dilepas
const YAW_DAMP = 5 // kehalusan rotasi (makin besar makin responsif)
const YAW_DELAY_MS = 1000 // jeda setelah masuk mode gerak sebelum rotasi mouse/swipe aktif
const DEBUG_CAM = false // true = cetak status ke console saat mouse digerakkan
const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2)

// Interaksi barang (mode bermain)
const TABLE_BOX = new THREE.Box3() // diisi oleh Table, dipakai untuk membatasi area taruh

const TABLE_FULL = new THREE.Box3() // seluruh meja (kayu + besi), untuk batas taruh
const TABLE_MESHES = [] // semua mesh meja, untuk membaca tinggi permukaan
const SURFACE_SAMPLE = 0.8 // titik cek di tepi alas barang (x setengah ukuran), 0 = hanya titik tengah
const surfaceRay = new THREE.Raycaster()
const DOWN = new THREE.Vector3(0, -1, 0)

// tinggi permukaan meja tertinggi di bawah alas barang di (x, z)
function surfaceY(x, z, hx, hz) {
  const fallback = TABLE_BOX.isEmpty() ? 0 : TABLE_BOX.max.y
  if (!TABLE_MESHES.length || TABLE_FULL.isEmpty()) return fallback
  const k = SURFACE_SAMPLE
  const pts = [
    [x, z],
    [x - hx * k, z - hz * k],
    [x + hx * k, z - hz * k],
    [x - hx * k, z + hz * k],
    [x + hx * k, z + hz * k],
  ]
  let best = -Infinity
  const from = new THREE.Vector3()
  for (const [px, pz] of pts) {
    from.set(px, TABLE_FULL.max.y + 1, pz)
    surfaceRay.set(from, DOWN)
    const hit = surfaceRay.intersectObjects(TABLE_MESHES, false)[0]
    if (hit && hit.point.y > best) best = hit.point.y
  }
  return best === -Infinity ? fallback : best
}

// Rintangan statis (mesin). Kotaknya dibaca dari model saat dimuat.
const OBSTACLES = new Map() // key -> Box3
const OBSTACLE_GAP = 0.03 // jarak tambahan antara barang dan mesin

const OBSTACLE_EPS = 1e-3 // toleransi pembulatan

function overlapsBox(x, z, hx, hz, b) {
  const cx = (b.min.x + b.max.x) / 2
  const cz = (b.min.z + b.max.z) / 2
  const bx = (b.max.x - b.min.x) / 2
  const bz = (b.max.z - b.min.z) / 2
  return (
    Math.abs(x - cx) < hx + bx - OBSTACLE_EPS &&
    Math.abs(z - cz) < hz + bz - OBSTACLE_EPS
  )
}

// geser (x, z) keluar dari rintangan ke SISI TERDEKAT; hx, hz = setengah ukuran barang
function resolveObstacles(x, z, hx, hz) {
  hx += OBSTACLE_GAP
  hz += OBSTACLE_GAP
  const boxes = [...OBSTACLES.values()].filter((b) => !b.isEmpty())
  const hit = boxes.find((b) => overlapsBox(x, z, hx, hz, b))
  if (!hit) return { x, z }

  const inTable = (px, pz) =>
    TABLE_BOX.isEmpty() ||
    (px - hx >= TABLE_BOX.min.x - OBSTACLE_EPS &&
      px + hx <= TABLE_BOX.max.x + OBSTACLE_EPS &&
      pz - hz >= TABLE_BOX.min.z - OBSTACLE_EPS &&
      pz + hz <= TABLE_BOX.max.z + OBSTACLE_EPS)

  // jarak dorong ke tiap sisi (dari posisi barang), lalu urutkan dari yang terkecil
  const candidates = [
    { side: 'kiri', x: hit.min.x - hx, z },
    { side: 'kanan', x: hit.max.x + hx, z },
    { side: 'belakang', x, z: hit.min.z - hz },
    { side: 'depan', x, z: hit.max.z + hz },
  ]
    .map((c) => ({ ...c, d: Math.abs(c.x - x) + Math.abs(c.z - z) }))
    .map((c) => ({
      ...c,
      ok:
        inTable(c.x, c.z) &&
        !boxes.some((b) => overlapsBox(c.x, c.z, hx, hz, b)),
    }))
    .sort((a, b) => a.d - b.d)

  // console.log('[obstacle]', candidates.map((c) => `${c.side}:${c.d.toFixed(2)}:${c.ok}`).join(' '))

  const best = candidates.find((c) => c.ok)
  return best ? { x: best.x, z: best.z } : { x, z }
}

function useObstacle(key, scenes) {
  useEffect(() => {
    if (!OBSTACLES.has(key)) OBSTACLES.set(key, new THREE.Box3())
    const box = OBSTACLES.get(key)
    scenes.forEach((s) => {
      s.updateWorldMatrix(true, true)
      box.expandByObject(s)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

const PICK = {
  lift: 0.9, // PC: tinggi angkat = tinggi benda x angka ini
  toward: 0.8, // PC: seberapa maju ke arah kamera (x ukuran benda)
  mobileDist: 0.45, // jarak dari kamera (makin kecil = makin dekat dan makin besar di layar)
  mobileRight: 0.12, // geser ke kanan, sedikit saja
  mobileDown: 0.25, // geser ke bawah, sedikit saja tadi 1
  damp: 12, // kehalusan gerak (makin besar makin cepat menempel)
  margin: 0.02, // jarak aman dari tepi meja
  tapMove: 10, // px, geser lebih dari ini dianggap swipe, bukan tap
  holdDist: 0.6, // PC: jarak barang dari kamera = (jarak kamera ke barang) x angka ini
  tilt: 1, // PC: 1 = ikut miring penuh mengelilingi kamera, 0 = tidak miring sama sekali
  holdRight: 0.5, // PC: geser barang ke kanan kursor (x ukuran barang)
  holdDown: 0.5, // PC: geser barang ke bawah kursor (x ukuran barang)
  inspectFill: 0.5,
  inspectFillMobile: 0.6,
  spinSpeed: 0.01, // mode lihat: kecepatan putar per piksel geser
  dim: 0.55, // mode lihat: gelap latar (0 sampai 1)
}

const LID_ANIM = {
  vacumMs: 350,    // lama vacum naik
  pauseMs: 120,    // jeda sebelum tutup naik
  lidMs: 500,      // lama tutup naik
  vacumRise: 0.25, // x tinggi tutup
  lidRise: 0.8,    // x tinggi tutup
}

// sudut miring tutup susu dari tegak lurus (derajat)
// positif = naik ke arah depan, negatif = ke arah belakang
const MILK_TILT_DEG = 50

const MILK_ANIM = {
  lidMs: 500,
  lidRise: 1.2,
  dir: new THREE.Vector3(
    0,
    Math.cos(THREE.MathUtils.degToRad(MILK_TILT_DEG)),
    Math.sin(THREE.MathUtils.degToRad(MILK_TILT_DEG))
  ),
}

let uiState = { held: false, inspecting: false, jar: null, busy: false, menu: null, focus: null, bean: false, rev: 0, item: null, pair: null }
// menu: { anchor: Vector3, actions: [{ label, run }] } ; focus: Vector3 titik zoom

// jar: null (bukan toples) atau { lidOn, view } milik toples yang sedang dipegang
const uiListeners = new Set()
function setUI(patch) {
  if (Object.keys(patch).every((k) => patch[k] === uiState[k])) return
  uiState = { ...uiState, ...patch }
  uiListeners.forEach((f) => f())
}
// paksa UI dan canvas update untuk data di luar uiState (tutup, corong)
const refresh = () => setUI({ menu: null, rev: uiState.rev + 1 })
// aksi milik toples yang sedang dipegang, dipanggil oleh tombol di Hero
const JAR_ACTIONS = { current: null }
function useUI() {
  return useSyncExternalStore(
    (cb) => {
      uiListeners.add(cb)
      return () => uiListeners.delete(cb)
    },
    () => uiState
  )
}

// [benda dipegang][benda target]. Tambah interaksi baru cukup di sini
const INTERACTIONS = {
  mug2: {
    scales: {
      place: 'Letakan',
      take: 'Ambil gelas',
      offsetZ: -0.15, // x kedalaman timbangan; negatif = mundur menjauhi kamera
      offsetY: 0,     // x tinggi gelas; positif = lebih naik
    },
  },
}

const FOCUS = {
  dist: 0.3,
  rise: 0.5,       // pakai nilaimu sekarang
  damp: 5,
  holdScale: 0.6, // jarak benda di tangan saat zoom; makin kecil = makin dekat ke kamera
}

const ITEMS = new Map() // id -> aksi benda
const PLACED = new Map() // idTarget -> idBendaDiAtasnya
const MENU_EL = { current: null }

const POUR = {
  host: 'scales',
  guest: 'mug2',
  holdMs: 200,     // tahan selama ini baru menuang
  tiltDeg: 105,    // kemiringan toples
  side: 0.6,      // posisi mulut toples ke kanan, x lebar mug
  height: 0.7,     // tinggi mulut toples di atas mug, x tinggi mug
  damp: 6,         // kecepatan toples naik
  gramsPerSec: 5,  // kecepatan angka bertambah
  stream: 6,      // jumlah biji di aliran
  fallSpeed: 1.8,  // kecepatan jatuh
  startIn: 0.3,   // sebelumnya 0.35
  forward: 0.3,    // seberapa jauh biji maju keluar dari mulut toples, x lebar toples
  forwardAt: 0.3,  // bagian awal perjalanan (0 sampai 1) yang dipakai untuk maju sebelum jatuh
  endShift: 0.25,  // geser titik jatuh ke kanan, x lebar mug (0 = tepat di tengah mug)
}

const MUG_BEANS = {
  max: 250,     // jumlah biji maksimal (sekitar 18 g)
  size: 0.15,   // x diameter dalam mug
  wall: 0.12,
  floor: 0.25,
}

const BEAN_WEIGHT = { min: 0.11, max: 0.17 } // gram per biji

// BEAN_TOTALS[i] = total berat biji ke-1 sampai ke-(i+1)
const BEAN_TOTALS = []
for (let i = 0, sum = 0; i < MUG_BEANS.max; i++) {
  sum += THREE.MathUtils.lerp(BEAN_WEIGHT.min, BEAN_WEIGHT.max, Math.random())
  BEAN_TOTALS.push(sum)
}

const beanCount = (grams) => {
  let n = 0
  while (n < BEAN_TOTALS.length && BEAN_TOTALS[n] <= grams) n++
  return n
}
const mugWeight = (grams) => BEAN_TOTALS[beanCount(grams) - 1] ?? 0

const TAKE = { step: 1, target: 18 }
const HELD_BEAN_SIZE = 0.05 // ukuran biji yang dipegang di layar
let lastBeanAt = 0

function takeBean() {
  const g = Math.round(POUR_STATE.grams * 10) / 10
  let next = g - TAKE.step
  if (g > TAKE.target && next < TAKE.target) next = TAKE.target
  POUR_STATE.grams = Math.max(0, Math.round(next * 10) / 10)
}

const TILT_AXIS = new THREE.Vector3(0, 0, 1)

const POUR_STATE = {
  jarId: null, // toples yang sedang menuang
  ready: false, // toples sudah sampai di posisi tuang
  grams: 0,
  beanSize: 0,
  mug: null, // { center, size, min, max }
  from: new THREE.Vector3(),
  start: new THREE.Vector3(), // titik awal aliran biji
  to: new THREE.Vector3(),
  out: new THREE.Vector3(),   // titik di luar mulut toples, tempat biji mulai jatuh
  gramsPerSec: 2,  // sekitar 14 biji per detik
}

function stopPour() {
  const wasPouring = POUR_STATE.jarId
  POUR_STATE.jarId = null
  POUR_STATE.ready = false
  if (wasPouring) refresh()
}

const hostOf = (id) =>
  PLACED.has(id) ? id : [...PLACED].find(([, guest]) => guest === id)?.[0]

function openPlaceMenu(guestId, hostId) {
  const rule = INTERACTIONS[guestId][hostId]
  setUI({
    menu: {
      anchor: ITEMS.get(hostId).top(),
      actions: [
        {
          label: rule.place,
          run: () => {
            ITEMS.get(guestId).placeOn(ITEMS.get(hostId), rule)
            PLACED.set(hostId, guestId)
          },
        },
      ],
    },
  })
}

function openPlacedMenu(hostId, holding = false) {
  const guestId = PLACED.get(hostId)
  const rule = INTERACTIONS[guestId][hostId]
  const actions = uiState.focus
  ? []
  : [
      {
        label: 'Lihat',
      run: () => {
        const box = new THREE.Box3().setFromObject(ITEMS.get(hostId).group())
        box.expandByObject(ITEMS.get(guestId).group())
        setUI({ menu: null, focus: box.getCenter(new THREE.Vector3()) })
      },
    },
  ]
  if (!holding) {
    actions.push({
      label: rule.take,
      run: (e) => {
        PLACED.delete(hostId)
        setUI({ menu: null })
        ITEMS.get(guestId).pickUp(e.clientX, e.clientY)
      },
    })
  }
  setUI({ menu: { anchor: ITEMS.get(hostId).top(), actions } })
}

const MACHINES = new Map() // id -> group mesin

const BASE_CAM = new THREE.Vector3() // posisi kamera sebelum di-zoom

// at = mesin tempat barang sedang terkunci (null = tidak terkunci)
// spots = mesin yang bisa dipakai; null = posisi awal model
const DOCKS = {
  porta: {
    take: 'Ambil portafilter',
    at: 'machine1',
    spots: {
      machine1: null,
      machine2: {
        x: 0,          // x lebar mesin2; positif = ke kanan
        drop: 1.4,     // x tinggi portafilter; makin besar = makin rendah
        forward: 0.55, // x kedalaman mesin2; makin besar = makin ke depan
      },
    },
  },
  mug1: { take: 'Ambil mug', at: 'machine1', spots: { machine1: null } },
}
let lastReleaseAt = 0

// jarak dan tinggi zoom khusus mesin (mesin lebih besar, jadi tidak terlalu dekat)
const MACHINE_VIEW = {
  machine1: { dist: 0.55, rise: 0 },
  machine2: { dist: 0.55, rise: 0 },
}

const LID2 = { open: false }
const LID2_HINGE = {
  angle: 70, // derajat bukaan
  damp: 6,   // kecepatan buka/tutup
}

const HOPPER = {
  grams: 0,        // berat biji yang tersimpan di corong
  funnel: null,    // diisi oleh HopperBeans
  side: 0.2,       // posisi mulut mug ke kanan, x lebar corong
  height: 0.6,     // tinggi mulut mug di atas corong, x tinggi mug
  endShift: 0.05,  // titik jatuh biji, x lebar corong
  gramsPerSec: 5,  // kecepatan pindah
  startUp: 0.2,  // tinggi titik awal aliran (di dalam mug)
  outUp: 0.1,    // tinggi titik mulai jatuh (di luar mulut mug)
}
const HOPPER_BEANS = { max: 250, size: 0.13, wall: 0.2, floor: 0.3 }

const GRIND = {
  on: false,
  body: null,        // diisi oleh Machine2
  gramsPerSec: 2,    // kecepatan menggiling
  color: '#4A2C17',
  // posisi serbuk, relatif terhadap badan mesin2
  x: 0,              // x lebar; positif = kanan
  forward: 0.2,      // x kedalaman; positif = maju
  top: 0.6,         // titik keluar serbuk (0 = dasar mesin, 1 = puncak)
  bottom: 0.1,       // titik akhir jatuh tanpa portafilter
  bottomPorta: 0.25, // titik akhir jatuh kalau ada portafilter
  count: 80,         // jumlah butiran
  grain: 0.02,       // ukuran butiran, x lebar mesin
  spread: 0.04,      // lebar sebaran, x lebar mesin
  speed: 1.8,        // kecepatan jatuh
  loss: null
}

const GRIND_LOSS = {
  chance: 0.9, // peluang tercecer: 0.5 = 50%, 1 = selalu
  min: 1,      // gram
  max: 1.5,    // gram
}

function rollLoss(total) {
  const grams =
    Math.random() < GRIND_LOSS.chance
      ? THREE.MathUtils.randFloat(GRIND_LOSS.min, GRIND_LOSS.max)
      : 0
  return { left: grams, ratio: total > 0 ? Math.min(1, grams / total) : 0 }
}

const PORTA = { grams: 0, smooth: 0, level: 0, packed: 0, filter: false }

const FILTER_FIT = {
  duration: 1.2, // lama animasi (detik)
  lift: 0.8,     // tinggi di atas portafilter sebelum turun, x lebar filter
  gap: 0,        // jarak filter dari bubuk, x tinggi filter (negatif = lebih turun)
  scale: 1,      // ukuran filter saat terpasang (kalau kebesaran, mis. 0.9)
}

// status tiap tahap, tinggal dibaca: PORTA_STATUS.weissDone
const PORTA_STATUS = {
  get weissDone() { return PORTA.grams > 0 && PORTA.smooth >= 1 },
  get distributionDone() { return PORTA.grams > 0 && PORTA.level >= 1 },
  get tampDone() { return PORTA.grams > 0 && PORTA.packed >= 1 },
}

const TAMP = {
  compress: 0.2, // bubuk menipis 20% setelah ditekan
  duration: 0.8, // lama turun lalu naik (detik)
  travel: 0.05,  // jarak gagang turun, x tinggi tamp
  gap: 0,        // jarak tamp dari bubuk, x tinggi tamp (negatif = lebih turun)
}

const STIR = {
  on: false,
  t: 0,
  secPerGram: 1,    // lama mengaduk per gram bubuk (detik)
  flipDeg: 180,     // 0 kalau jarum weiss ternyata sudah menghadap bawah
  gap: 0,        // jarak ujung jarum dari permukaan bubuk, x tinggi weiss (negatif = menusuk)
  radiusMin: 0.15,  // radius putar terkecil, x radius bubuk
  radiusMax: 0.4,   // radius putar terbesar, x radius bubuk (jaga < 1 supaya tetap di dalam)
  speed: 4,         // kecepatan putar (radian per detik)
  breathe: 1.5,     // kecepatan radius mengecil dan membesar
  damp: 14,         // kehalusan gerak weiss saat mengaduk
}

const LEVEL = {
  speedUp: 2, // 2 = dua kali lebih cepat dari weiss
  flipDeg: 0, // 180 kalau alatnya ternyata terbalik
  gap: 0,     // jarak alat dari permukaan, x tinggi alat (negatif = lebih turun)
  spin: 4,    // kecepatan putar (radian per detik), 0 = diam
}

const STIR_REF = { powder: null }

const MILK_POUR = {
  on: false,
  from: new THREE.Vector3(), // titik keluar susu
  tilt: 60,        // kemiringan karton (derajat)
  side: 0.6,       // mulut karton ke kanan dari tengah cup, x radius cairan
  height: 0.35,    // mulut karton di atas bibir cup, x kedalaman cup
  duration: 6,     // detik dari kosong sampai hampir penuh
  zoomOut: 1.7,    // makin besar, tampilan makin jauh
  toolDist: 0.85,  // jarak susu saat dipegang (harus di bawah 1)
  drop: 0.07,      // tebal aliran, x radius cairan
  count: 70,
  speed: 1.8,
}
const MILK_CUP = { level: 0 } // 0 kosong, 1 hampir penuh
const MILK_FILL = {
  color: '#f7f3ea',
  floor: 0.08,  // dasar susu, x tinggi cup
  max: 0.88,    // tinggi maksimal (hampir penuh)
  radius: 0.48,  // x lebar dasar cup
}
const MILK_REF = { liquid: null }

const STEAM = {
  on: false,
  holding: false,
  heat: 0,        // sudah berapa detik susu dikukus
  duration: 15,
  insert: 0.5,    // kedalaman ujung pipa dari bibir cup, x tinggi cup
  yaw: 90,        // putaran cup (derajat), bagian lancip ke arah mesin
  tilt: 1,        // 1 = semiring pipa, 0 = tegak
  wall: 0.7,     // 0 = ujung pipa di tengah, makin besar makin nempel dinding
  wallAngle: 180,   // putar posisi sentuhan di sekeliling dinding (derajat)
  puffs: 18,
  size: 0.5,      // besar gumpalan uap, x radius susu
  length: 1.8,    // jauh uap bergerak, x radius susu
  opacity: 0.35,
  speed: 0.8,
}

const LATTE = {
  on: false,
  from: new THREE.Vector3(),
  tilt: 55,       // kemiringan milk cup (derajat)
  side: 0.7,      // corot ke kanan dari tengah mug, x radius cairan mug
  height: 0.15,   // corot di atas bibir mug, x tinggi mug
  duration: 8,    // detik untuk mengisi mug dari kosong sampai penuh
  color: '#B98A62', // warna latte
  fullAt: 0.37,
  to: new THREE.Vector3(), // titik jatuh susu
}

const ART = {
  startAt: 0.67,   // isi mug saat susu mulai jadi foam
  seconds: 12,     // total waktu tuang foam
  flow: 0.08,      // kecepatan bulatan foam membesar
  start: 0.08,     // ukuran awal bulatan (1 = radius mug)
  newDist: 0.08,   // sebelumnya 0.16, supaya lingkaran saling menimpa
  group: null,     // satu kali tahan = satu grup
  nextGroup: 0,
  pullSpeed: 1.2,  // gerakan lebih cepat dari ini = tarikan
  pullWidth: 0.16, // lebar area yang ikut tertarik
  pullPower: 0.65, // kekuatan tarikan
  smooth: 18,      // kehalusan gerak titik tuang
  height: 0.3,     // tinggi corot di atas permukaan, x tinggi mug
  limit: 0.85,     // batas area tuang
  color: '#fbf6ec',
  blobs: [], current: null, last: null,
  point: new THREE.Vector2(), target: new THREE.Vector2(),
  wait: false, ready: false, dirty: false,
}

function createArtDisc() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const geo = new THREE.CircleGeometry(1, 64)
  geo.rotateX(-Math.PI / 2)
  const disc = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      map: texture, transparent: true, depthWrite: false, roughness: 0.6,
      polygonOffset: true, polygonOffsetFactor: -2,
    })
  )
  disc.position.y = 0.503
  disc.renderOrder = 1
  disc.raycast = NO_RAYCAST
  disc.visible = false
  disc.userData = { ctx: canvas.getContext('2d'), texture, size: canvas.width }
  return disc
}

function drawArt(disc) {
  const { ctx, texture, size } = disc.userData
  ctx.clearRect(0, 0, size, size)
  ctx.fillStyle = ART.color
  ctx.strokeStyle = LATTE.color
  ctx.lineWidth = size * 0.05 // yang terlihat hanya separuhnya

  const groups = new Map()
  ART.blobs.forEach((b) => {
    if (!groups.has(b.group)) groups.set(b.group, [])
    groups.get(b.group).push(b)
  })

  groups.forEach((list) => {
    const paths = list.map((b) => {
      const path = new Path2D()
      b.pts.forEach(([x, z]) => path.lineTo(((x + 1) / 2) * size, ((z + 1) / 2) * size))
      path.closePath()
      return path
    })
    // garis dulu, lalu isi menutupi garis di bagian dalam
    paths.forEach((p) => ctx.stroke(p))
    paths.forEach((p) => ctx.fill(p))
  })
  texture.needsUpdate = true
}

function spreadFoam(x, z, area, own) {
  ART.blobs.forEach((b) => {
    if (b.group === ART.group && b !== own) return // satu tahanan tidak saling mendorong
    b.pts.forEach((p) => {
      const dx = p[0] - x
      const dz = p[1] - z
      const k = Math.sqrt(1 + area / Math.max(dx * dx + dz * dz, 1e-4))
      p[0] = x + dx * k
      p[1] = z + dz * k
    })
  })
}

// tarikan cepat menyeret foam yang dilewati
function pullFoam(a, x, z) {
  const mx = x - a.x
  const mz = z - a.z
  const len2 = mx * mx + mz * mz
  ART.blobs.forEach((b) =>
    b.pts.forEach((p) => {
      const t = THREE.MathUtils.clamp(((p[0] - a.x) * mx + (p[1] - a.z) * mz) / len2, 0, 1)
      const d = Math.hypot(p[0] - a.x - mx * t, p[1] - a.z - mz * t)
      const w = Math.exp(-(d * d) / (2 * ART.pullWidth ** 2)) * ART.pullPower
      p[0] += mx * w
      p[1] += mz * w
    })
  )
}

// jaga tetap di dalam mug dan tambah titik di sisi yang meregang
function tidyFoam() {
  ART.blobs.forEach((b) => {
    const out = []
    b.pts.forEach((p, i) => {
      const q = b.pts[(i + 1) % b.pts.length]
      const r = Math.hypot(p[0], p[1])
      if (r > 0.97) {
        p[0] *= 0.97 / r
        p[1] *= 0.97 / r
      }
      out.push(p)
      if (out.length < 500 && Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.07) {
        out.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2])
      }
    })
    b.pts = out
  })
}

function pourFoam(x, z, d, flowing) {
  const a = ART.last
  const speed = a ? Math.hypot(x - a.x, z - a.z) / d : 0
  if (speed > ART.pullSpeed) {
    pullFoam(a, x, z)
    ART.current = null
  } else if (flowing) {
    if (ART.group === null) ART.group = ART.nextGroup++
    const c = ART.current
    if (!c || Math.hypot(x - c.x, z - c.z) > ART.newDist) {
      spreadFoam(x, z, ART.start ** 2)
      const pts = Array.from({ length: 72 }, (_, i) => {
        const t = (i / 72) * Math.PI * 2
        return [x + Math.cos(t) * ART.start, z + Math.sin(t) * ART.start]
      })
      const blob = { pts, group: ART.group }
      ART.current = { x, z, blob }
      ART.blobs.push(blob)
    } else {
      spreadFoam(c.x, c.z, d * ART.flow, c.blob)
    }
  }
  ART.last = { x, z }
  tidyFoam()
  ART.dirty = true
}

const PIPE_REF = { tip: null, box: null }

const steamActions = () => [
  {
    label: STEAM.on ? 'Hentikan uap' : 'Kukus susu',
    bottom: true,
    run: () => {
      STEAM.on = !STEAM.on
      STEAM.holding = false
      refresh()
    },
  },
]

const STIR_AXIS = new THREE.Vector3(0, 0, 1)
const STIR_TMP = {
  q: new THREE.Quaternion(),
  flip: new THREE.Quaternion(),
  p: new THREE.Vector3(),
  up: new THREE.Vector3(),
  ex: new THREE.Vector3(),
  ez: new THREE.Vector3(),
}

const PORTA_POWDER = {
  full: 20,     // gram saat keranjang terlihat penuh
  radius: 0.4, // x lebar portafilter
  back: 0.45,    // jarak pusat keranjang dari ujung belakang, x lebar, 0.5
  floor: 0.6,  // dasar serbuk, x tinggi portafilter
  depth: 0.3,   // tebal saat penuh, x tinggi portafilter
}

const BREW = {
  on: false,
  t: 0,
  duration: 20, // lama ekstraksi (detik)
  waterColor: '#dfeaf0',
  coffeeColor: '#4A2C17',
  // semua jarak di bawah ini x lebar portafilter
  headX: 0,

  headZ: 0.32, // makin besar, aliran makin MAJU ke arah gagang

  headY: 0.05,    // TITIK MULAI tanpa portafilter, dari dasar keranjang

  spoutY: 0.2,      // makin besar, titik mulai makin NAIK
  spread: 0.35,    // jarak tiap aliran ke kiri dan kanan

  splitAt: 0.25,  // di bagian mana aliran selesai membelah (0 sampai 1)
  end: 1,         // TITIK AKHIR tanpa mug, di bawah portafilter
  drop: 0.015,    // ukuran butiran air
  count: 120,     // butiran saat ada portafilter
  dripCount: 14,  // butiran saat tanpa portafilter (sedikit-sedikit)
  speed: 1.6,     // kecepatan jatuh
}

const CUP = { level: 0, coffee: 0, milk: 0 }

const CUP_FILL = {
  floor: 0.2,  // dasar cairan, x tinggi mug
  max: 0.5,     // TINGGI MAKSIMAL cairan, x tinggi mug
  radius: 0.42, // x lebar mug
  x: -0.07,         // negatif = menjauh dari gagang
  z: 0,
  latte: 0.92,      // tinggi maksimal setelah ditambah susu, x tinggi mug
  radiusTop: 0.44,  // lebar permukaan saat penuh, x lebar mug
}
const BREW_REF = { cup: null }

const brewActions = () => [
  {
    label: BREW.on ? 'Hentikan seduh' : 'Seduh espreso',
    bottom: true,
    run: () => {
      BREW.on = !BREW.on
      BREW.t = 0
      refresh()
    },
  },
]

const emptyActions = () =>
  HOPPER.grams > 0
    ? [
        {
          label: GRIND.on ? 'Stop giling' : 'Giling kopi',
          bottom: true,
          run: () => {
            GRIND.on = !GRIND.on
            refresh()
          },
        },
        {
          label: `Kosongkan corong (${HOPPER.grams.toFixed(1)} g)`,
          run: () => {
            HOPPER.grams = 0
            GRIND.on = false
            GRIND.loss = null
            refresh()
          },
        },
      ]
    : []

const DISTRIBUTE = {
  toolDist: 0.6, // jarak alat dari kamera = jarak bidang gelap x angka ini (harus < 1 supaya di depan bidang gelap)
  pairs: [
    {
      tool: 'weiss',
      target: 'porta',
      label: 'Urai gumpalan',
      ready: () => PORTA.grams > 0,
    },
    {
      tool: 'distribution',
      target: 'porta',
      label: 'Ratakan permukaan',
      ready: () => PORTA_STATUS.weissDone, // setelah weiss selesai
    },
    {
      tool: 'tamp',
      target: 'porta',
      label: 'Padatkan',
      ready: () => PORTA_STATUS.distributionDone, // setelah diratakan
    },
    {
      tool: 'filter',
      target: 'porta',
      label: 'Letakan filter',
      ready: () => PORTA_STATUS.tampDone,
      run: () => placeFilter(),
    },
    {
      tool: 'milk',
      target: 'milkcup',
      label: 'Tuang susu',
      ready: () => true,
    },
    {
      tool: 'milkcup',
      target: 'mug1',
      label: 'Tuang latte',
      ready: () => STEAM.heat >= STEAM.duration && MILK_CUP.level > 0 && CUP.coffee > 0,
    },
  ],
}

function openUseMenu({ otherId, pair }) {
  setUI({
    menu: {
      anchor: ITEMS.get(otherId).top(),
      actions: [
        {
          label: pair.label,
          run: (e) => (pair.run ? pair.run() : startDistribute(pair, e.clientX, e.clientY)),
        },
      ],
    },
  })
}

function startDistribute(pair, x, y) {
  const { tool, target } = pair
  if (!ITEMS.has(tool) || !ITEMS.has(target)) return
  if (DOCKS[target]) DOCKS[target].at = null // portafilter diangkat dari mesin
  GRIND.on = false
  ITEMS.get(tool).enterPair(x, y)
  ITEMS.get(target).enterPair(x, y)
  setUI({
    menu: null,
    held: true,
    item: target,
    inspecting: true,
    jar: null,
    pair: { tool, target },
  })
}

function endDistribute() {
  STIR.on = false
  const pair = uiState.pair
  if (!pair) return
  ITEMS.get(pair.tool)?.leavePair() // weiss kembali ke tempat semula
  setUI({ pair: null })
}

function placeFilter() {
  const holdingFilter = uiState.held && uiState.item === 'filter'
  ITEMS.get('filter')?.leavePair() // lepas dari tangan
  PORTA.filter = true
  if (holdingFilter) setUI({ held: false, inspecting: false })
  refresh()
}

function removeFilter() {
  PORTA.filter = false
  ITEMS.get('filter')?.leavePair() // kembali ke posisi awal
  refresh()
}

function machineBox(id) {
  const box = new THREE.Box3().setFromObject(MACHINES.get(id))
  const center = box.getCenter(new THREE.Vector3())
  const anchor = new THREE.Vector3(center.x, center.y, box.max.z)
  return { center, anchor }
}

const lidAction = () => ({
  label: LID2.open ? 'Tutup' : 'Buka tutup',
  run: () => {
    LID2.open = !LID2.open
    refresh()
  },
})

const placeAction = (itemId, machineId) => ({
  label: 'Letakan',
  run: () => {
    ITEMS.get(itemId).dockTo(machineId)
    DOCKS[itemId].at = machineId
  },
})

// tombol "Ambil ..." untuk semua barang yang terkunci di mesin ini
const takeActions = (machineId) =>
  Object.entries(DOCKS)
    .filter(([itemId, dock]) => dock.at === machineId && ITEMS.has(itemId))
    .map(([itemId, dock]) => ({
      label: dock.take,
      run: (e) => {
        dock.at = null
        setUI({ menu: null })
        ITEMS.get(itemId).pickUp(e.clientX, e.clientY)
      },
    }))

function openMachineMenu(id, holding = false, extra = []) {
  const { center, anchor } = machineBox(id)
  const actions = [
    ...extra,
    {
      label: 'Lihat',
      run: () =>
        setUI({
          menu: null,
          focus: Object.assign(center, MACHINE_VIEW[id], { isMachine: true, machine: id }),
        }),
    },
    ...(holding ? [] : takeActions(id)),
  ]
  if (id === 'machine2') actions.push(lidAction(), ...emptyActions())
  if (id === 'machine1') actions.push(...brewActions(), ...steamActions())
  setUI({ menu: { anchor, actions } })
}

function openDockMenu(itemId, machineId) {
  openMachineMenu(machineId, true, [placeAction(itemId, machineId)])
}

// menu saat sedang zoom di mesin (tanpa "Lihat")
function openFocusMenu(machineId, holding = false, itemId) {
  const actions = holding ? [] : takeActions(machineId)
  if (holding && DOCKS[itemId] && machineId in DOCKS[itemId].spots) {
    actions.push(placeAction(itemId, machineId))
  }
  if (machineId === 'machine2') actions.push(lidAction(), ...emptyActions())
  if (machineId === 'machine1') actions.push(...brewActions(), ...steamActions())
  if (!actions.length) return
  setUI({ menu: { anchor: machineBox(machineId).anchor, actions } })
}

function MachineZone({ id, mode, children }) {
  const ref = useRef(null)

  useEffect(() => {
    MACHINES.set(id, ref.current)
    return () => {
      MACHINES.delete(id)
    }
  }, [id])

  // sedang zoom ke mesin ini dengan tangan kosong
  const viewing = () => uiState.focus?.machine === id && !uiState.held && !uiState.bean
  // tampilan biasa dengan tangan kosong
  const idle = () => mode === 'move' && !uiState.held && !uiState.bean && !uiState.focus

  return (
    <group
      ref={ref}
      onPointerOver={() => {
        if (idle() || viewing()) document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = ''
      }}
      onClick={(e) => {
        if (uiState.busy || e.delta > PICK.tapMove) return
        if (!viewing() && !idle()) return
        const now = performance.now()
        if (now - lastReleaseAt < 300 || now - lastBeanAt < 300) return
        e.stopPropagation()
        if (uiState.menu) return setUI({ menu: null })
        if (viewing()) return openFocusMenu(id)
        openMachineMenu(id)
      }}
    >
      {children}
    </group>
  )
}

function MenuAnchor() {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const v = useMemo(() => new THREE.Vector3(), [])

  useFrame(() => {
    const el = MENU_EL.current
    const menu = uiState.menu
    if (!el || !menu) return
    camera.updateMatrixWorld()
    v.copy(menu.anchor).project(camera)
    el.style.transform = `translate(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px)`
  })
  return null
}

const INSPECT = { planeDist: 0 } // jarak bidang redup dari kamera, diisi barang yang dilihat

function InspectDim() {
  const ref = useRef(null)
  const op = useRef(0)
  const camera = useThree((s) => s.camera)
  const invalidate = useThree((s) => s.invalidate)
  const v = useMemo(() => new THREE.Vector3(), [])

  useEffect(() => {
    uiListeners.add(invalidate)
    return () => uiListeners.delete(invalidate)
  }, [invalidate])

  useFrame((_, delta) => {
    const m = ref.current
    if (!m) return
    const target = uiState.inspecting ? PICK.dim : 0
    op.current = THREE.MathUtils.damp(op.current, target, 8, Math.min(delta, 0.05))
    m.visible = op.current > 0.002
    m.material.opacity = op.current
    camera.getWorldDirection(v)
    m.position.copy(camera.position).addScaledVector(v, INSPECT.planeDist || 1)
    m.quaternion.copy(camera.quaternion)
    if (Math.abs(op.current - target) > 0.002) invalidate()
  })

  return (
    <mesh ref={ref} renderOrder={999} visible={false} raycast={() => null}>
      <planeGeometry args={[5000, 5000]} />
      <meshBasicMaterial color="black" transparent opacity={0} depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

const WOOD = {
  light: '#F5C46E',
  dark: '#5A3A14',
  along: 10,
  across: 70,
  gain: 0.733,
  octaves: 2,
  contrast: 1.4,
  bias: -0.06,
  grainScale: 1,
}

const WOOD_MINI = {
  ...WOOD,
  light: '#B07A38',
  dark: '#3A2209',
  contrast: 1.5,
  bias: -0.04,
  grainScale: 0.3,
}

const WOOD_FRAGMENT_HEADER = `
varying vec3 vWoodPos;
uniform vec3 uWoodLight;
uniform vec3 uWoodDark;
uniform vec3 uWoodFreq;
uniform vec3 uWoodOrigin;
uniform float uWoodUnit;
uniform float uWoodGain;
uniform float uWoodContrast;
uniform float uWoodBias;

vec3 woodHash(vec3 p) {
  uvec3 q = uvec3(ivec3(p)) * uvec3(1597334673u, 3812015801u, 2798796415u);
  q = (q.x ^ q.y ^ q.z) * uvec3(1597334673u, 3812015801u, 2798796415u);
  return -1.0 + 2.0 * vec3(q) * (1.0 / float(0xffffffffu));
}

float woodGrad(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(
      mix(dot(woodHash(i + vec3(0.0, 0.0, 0.0)), f - vec3(0.0, 0.0, 0.0)),
          dot(woodHash(i + vec3(1.0, 0.0, 0.0)), f - vec3(1.0, 0.0, 0.0)), u.x),
      mix(dot(woodHash(i + vec3(0.0, 1.0, 0.0)), f - vec3(0.0, 1.0, 0.0)),
          dot(woodHash(i + vec3(1.0, 1.0, 0.0)), f - vec3(1.0, 1.0, 0.0)), u.x),
      u.y),
    mix(
      mix(dot(woodHash(i + vec3(0.0, 0.0, 1.0)), f - vec3(0.0, 0.0, 1.0)),
          dot(woodHash(i + vec3(1.0, 0.0, 1.0)), f - vec3(1.0, 0.0, 1.0)), u.x),
      mix(dot(woodHash(i + vec3(0.0, 1.0, 1.0)), f - vec3(0.0, 1.0, 1.0)),
          dot(woodHash(i + vec3(1.0, 1.0, 1.0)), f - vec3(1.0, 1.0, 1.0)), u.x),
      u.y),
    u.z);
}

float woodFactor(vec3 pos) {
  vec3 p = (pos - uWoodOrigin) / uWoodUnit * uWoodFreq;
  float sum = 0.0;
  float amp = 1.0;
  float total = 0.0;
  for (int i = 0; i < ${WOOD.octaves}; i++) {
    sum += woodGrad(p) * amp;
    total += amp;
    amp *= uWoodGain;
    p *= 2.0;
  }
  float n = 0.5 + 0.5 * (sum / total);
  return clamp(0.5 + (n - 0.5) * uWoodContrast + uWoodBias, 0.0, 1.0);
}
`

const LOW_END =
  typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

function createGlassMaterial() {
  if (LOW_END) {
    return new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      metalness: 0,
      roughness: 0.05,
      transparent: true,
      opacity: 0.25, // makin kecil = makin bening
      depthWrite: false,
      envMapIntensity: 1,
    })
  }
  return new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    metalness: 0,
    roughness: 0.04,
    transmission: 1,
    thickness: 0.02,
    ior: 1.45,
    side: THREE.FrontSide,
    envMapIntensity: 1,
  })
}

const FORCE_TOUCH_TEST = false // true = paksa perilaku HP di PC untuk uji coba
const IS_TOUCH = LOW_END || FORCE_TOUCH_TEST

const BEAN = {
  color: '#6B4226',
  coreColor: '#2E1B0E',
  size: 0.2,      // panjang biji = x diameter dalam toples
  spacing: 0.75,  // jarak antar biji = x panjang biji
  wall: 0.07,     // tebal dinding kaca = x radius
  floor: 0.04,    // tebal dasar = x tinggi toples
  fill: 0.65,     // tinggi isi = x tinggi toples
  hideTop: true,  // biji permukaan atas baru tampil saat tutup dibuka
}

// geometri dan material dibagi oleh semua toples
const CORE_MATERIAL = new THREE.MeshStandardMaterial({ color: BEAN.coreColor, roughness: 0.9 })
const CORE_GEOMETRY = new THREE.CylinderGeometry(1, 1, 1, 24)
const beanGeoCache = new WeakMap()
const NO_RAYCAST = () => {}

// gabungkan SEMUA mesh biji, pusatkan, jadikan sisi terpanjang = 1
function getBeanModel(scene) {
  if (beanGeoCache.has(scene)) return beanGeoCache.get(scene)
  scene.updateWorldMatrix(true, true)

  const parts = []
  scene.traverse((o) => {
    if (!o.isMesh) return
    const src = o.geometry.clone().applyMatrix4(o.matrixWorld)
    const flat = src.index ? src.toNonIndexed() : src
    if (!flat.attributes.normal) flat.computeVertexNormals()

    // atribut tiap bagian harus sama supaya bisa digabung
    const geo = new THREE.BufferGeometry()
    const count = flat.attributes.position.count
    geo.setAttribute('position', flat.attributes.position)
    geo.setAttribute('normal', flat.attributes.normal)
    geo.setAttribute('uv', flat.attributes.uv ?? new THREE.BufferAttribute(new Float32Array(count * 2), 2))

    geo.computeBoundingBox()
    const s = geo.boundingBox.getSize(new THREE.Vector3())
    parts.push({ geo, material: o.material, volume: s.x * s.y * s.z, name: o.name })
  })

  // bagian terbesar = badan biji
  const body = parts.reduce((a, b) => (b.volume > a.volume ? b : a))
  const materials = parts.map((p) => {
    const m = p.material.clone()
    m.side = THREE.DoubleSide
    if (p === body) {
      m.map = null
      m.vertexColors = false
      m.color.set(BEAN.color)
    }
    return m
  })

  const geometry = mergeGeometries(parts.map((p) => p.geo), true) // true = satu grup per bagian
  geometry.center()
  geometry.computeBoundingBox()
  const s = geometry.boundingBox.getSize(new THREE.Vector3())
  const k = 1 / Math.max(s.x, s.y, s.z)
  geometry.scale(k, k, k)

  console.log(`[biji] bagian: ${parts.map((p) => p.name).join(', ')}`)
  console.log(`[biji] ${geometry.attributes.position.count / 3} segitiga per biji`)

  const model = { geometry, materials }
  beanGeoCache.set(scene, model)
  return model
}

// acak yang hasilnya selalu sama untuk seed yang sama
function seededRandom(seed) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function buildBeans(jar, model, seed) {
  jar.updateWorldMatrix(true, true)
  const box = new THREE.Box3().setFromObject(jar)
  const size = box.getSize(new THREE.Vector3())
  const c = box.getCenter(new THREE.Vector3())

  const R = (Math.min(size.x, size.z) / 2) * (1 - BEAN.wall)
  // HP: biji lebih besar, jumlahnya jadi kira-kira setengah
  const bean = 2 * R * BEAN.size * (LOW_END ? Math.SQRT2 : 1)
  const step = bean * BEAN.spacing
  const bottom = box.min.y + size.y * BEAN.floor
  const top = bottom + size.y * BEAN.fill
  const rand = seededRandom(seed)
  const jitter = () => (rand() - 0.5) * bean * 0.2
  const items = [] // [x, y, z, terang]

  // KULIT: 2 lapis di dinding, lapis dalam lebih gelap
  ;[R - bean * 0.55, R - bean * 1.0].forEach((r, layer) => {
    const n = Math.floor((2 * Math.PI * r) / step)
    for (let row = 0, y = bottom + bean * 0.4; y < top - bean * 0.4; row++, y += step) {
      for (let i = 0; i < n; i++) {
        const a = ((i + (row % 2) * 0.5 + layer * 0.25) / n) * Math.PI * 2
        const shade = layer ? 0.55 : 0.75 + 0.25 * ((y - bottom) / (top - bottom))
        items.push([
          c.x + Math.cos(a) * r + jitter(),
          y + jitter(),
          c.z + Math.sin(a) * r + jitter(),
          shade,
        ])
      }
    }
  })
  const sideCount = items.length

  // permukaan atas: ditaruh paling akhir supaya bisa disembunyikan lewat mesh.count
  const rTop = R - bean * 0.55
  for (let x = -rTop; x <= rTop; x += step) {
    for (let z = -rTop; z <= rTop; z += step) {
      if (Math.hypot(x, z) > rTop) continue
      items.push([c.x + x + jitter(), top - bean * 0.3 + rand() * bean * 0.25, c.z + z + jitter(), 1])
    }
  }

  // SATU: semua biji dalam satu InstancedMesh, DIAM: diatur sekali
  const mesh = new THREE.InstancedMesh(model.geometry, model.materials, items.length)
  const dummy = new THREE.Object3D()
  const color = new THREE.Color()
  items.forEach(([x, y, z, shade], i) => {
    dummy.position.set(x, y, z)
    dummy.rotation.set(rand() * Math.PI * 2, rand() * Math.PI * 2, rand() * Math.PI * 2)
    dummy.scale.setScalar(bean * (0.92 + rand() * 0.16))
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
    // instanceColor sekarang hanya mengatur terang-gelap
    mesh.setColorAt(i, color.setScalar(shade * (0.9 + rand() * 0.2)))
  })
  mesh.computeBoundingBox()
  mesh.computeBoundingSphere()
  mesh.raycast = NO_RAYCAST // BISU

  // ISI: silinder gelap polos
  const core = new THREE.Mesh(CORE_GEOMETRY, CORE_MATERIAL)
  const coreH = top - bean * 0.6 - bottom
  core.scale.set(R - bean * 0.8, coreH, R - bean * 0.8)
  core.position.set(c.x, bottom + coreH / 2, c.z)
  core.raycast = NO_RAYCAST

  const group = new THREE.Group()
  group.add(mesh, core)
  group.userData.setOpen = (open) => {
    mesh.count = open || !BEAN.hideTop ? items.length : sideCount
  }
  group.userData.setOpen(false)
  console.log(`[biji] ${items.length} biji (${sideCount} di dinding)`)
  group.userData.beanSize = bean
  return group
}

function useCoffeeBeans(jar, seed) {
  const { scene } = useGLTF(COFFEE_URL)
  const beans = useMemo(() => buildBeans(jar, getBeanModel(scene), seed), [jar, scene, seed])
  useEffect(() => () => beans.children[0].dispose(), [beans])
  return beans
}

const ALL_MESHES = () => true

function useGlass(scene, filter = ALL_MESHES) {
  const glass = useMemo(() => createGlassMaterial(), [])
  const invalidate = useThree((s) => s.invalidate)

  useEffect(() => {
    scene.traverse((o) => {
      if (o.isMesh && filter(o)) o.material = glass
    })
    invalidate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, glass, invalidate])

  useEffect(() => () => glass.dispose(), [glass])
}

function createWoodMaterial(cfg = WOOD) {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0 })
  const uniforms = {
    uWoodLight: { value: new THREE.Color(cfg.light) },
    uWoodDark: { value: new THREE.Color(cfg.dark) },
    uWoodFreq: { value: new THREE.Vector3(cfg.along, cfg.across, cfg.across) },
    uWoodOrigin: { value: new THREE.Vector3() },
    uWoodUnit: { value: 1 },
    uWoodGain: { value: cfg.gain },
    uWoodContrast: { value: cfg.contrast },
    uWoodBias: { value: cfg.bias },
  }
  material.userData.wood = uniforms
  material.customProgramCacheKey = () => 'wood-noise-v3'
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWoodPos;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvWoodPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
      )

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${WOOD_FRAGMENT_HEADER}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float woodN = woodFactor(vWoodPos);
        diffuseColor.rgb = mix(uWoodLight, uWoodDark, woodN);`
      )
  }
  return material
}

function fitWood(material, meshes, cfg = WOOD) {
  const box = new THREE.Box3()
  meshes.forEach((m) => box.expandByObject(m))
  const size = box.getSize(new THREE.Vector3())
  const longIsX = size.x >= size.z

  const u = material.userData.wood
  u.uWoodOrigin.value.copy(box.min)
  u.uWoodUnit.value = Math.max(size.x, size.z)
  u.uWoodFreq.value
    .set(
      longIsX ? cfg.along : cfg.across,
      cfg.across,
      longIsX ? cfg.across : cfg.along
    )
    .multiplyScalar(cfg.grainScale)
}

function useWood(scene, cfg = WOOD_MINI) {
  const material = useMemo(() => createWoodMaterial(cfg), [cfg])
  const invalidate = useThree((s) => s.invalidate)

  useEffect(() => {
    scene.updateWorldMatrix(true, true)

    const meshes = []
    scene.traverse((o) => {
      if (o.isMesh) meshes.push(o)
    })

    meshes.forEach((m) => {
      m.material = material
    })
    fitWood(material, meshes, cfg)
    invalidate()
  }, [scene, material, cfg, invalidate])

  useEffect(() => () => material.dispose(), [material])
}

function patchDotMaterial(material, geometry, opts = {}) {
  geometry.computeBoundingBox()
  const box = geometry.boundingBox
  const size = box.getSize(new THREE.Vector3())

    // sumbu tertipis = normal piringan; dua sumbu lain = bidang titik
  const axes = [
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(0, 1, 0),
    new THREE.Vector3(0, 0, 1),
  ]
  const order = opts.plane === 'xz'
    ? [1, 0, 2] // alas keranjang menghadap atas (sumbu Y), titik di bidang X-Z
    : [0, 1, 2].sort((a, b) => size.getComponent(a) - size.getComponent(b))
  const longest = Math.max(size.getComponent(order[1]), size.getComponent(order[2]))

  const uniforms = {
    uDotColor: { value: new THREE.Color(FILTER_DOT_COLOR) },
    uDotBase: { value: new THREE.Color(FILTER_BASE_COLOR) },
    uDotMin: { value: box.min.clone() },
    uDotA: { value: axes[order[1]] },
    uDotB: { value: axes[order[2]] },
    uDotCell: { value: longest / (opts.count ?? FILTER_DOT_COUNT) },
    uDotRadius: { value: FILTER_DOT_RADIUS },
    uDotThreshold: { value: opts.threshold ?? FILTER_WHITE_THRESHOLD },
  }

  material.customProgramCacheKey = () => 'filter-dots-v2'
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDotLocal;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvDotLocal = transformed;'
      )

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vDotLocal;
        uniform vec3 uDotColor;
        uniform vec3 uDotBase;
        uniform vec3 uDotMin;
        uniform vec3 uDotA;
        uniform vec3 uDotB;
        uniform float uDotCell;
        uniform float uDotRadius;
        uniform float uDotThreshold;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        // diffuseColor di sini = warna asli (texture x color x vertex color)
        float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        float whiteMask = smoothstep(uDotThreshold - 0.05, uDotThreshold + 0.05, lum);

        vec3 dp = vDotLocal - uDotMin;
        vec2 c = vec2(dot(dp, uDotA), dot(dp, uDotB)) / uDotCell;
        c.x += mod(floor(c.y), 2.0) * 0.5;
        float d = length(fract(c) - 0.5);
        float aa = fwidth(d);
        float dotMask = 1.0 - smoothstep(uDotRadius - aa, uDotRadius + aa, d);

        vec3 dotted = mix(uDotBase, uDotColor, dotMask);
        diffuseColor.rgb = mix(diffuseColor.rgb, dotted, whiteMask);`
      )
  }
  material.needsUpdate = true
  return material
}

function useFilterDots(scene, opts) {
  const invalidate = useThree((s) => s.invalidate)

  useEffect(() => {
    const created = []

    scene.traverse((o) => {
      if (!o.isMesh) return
      const clone = (mat) => {
        const m = patchDotMaterial(mat.clone(), o.geometry, opts)
        m.side = THREE.DoubleSide
        created.push(m)
        return m
      }
      o.material = Array.isArray(o.material) ? o.material.map(clone) : clone(o.material)
    })

    invalidate()
    return () => created.forEach((m) => m.dispose())
  }, [scene, invalidate])
}

const PORTA_OPTS = { plane: 'xz', count: PORTA_DOT_COUNT, threshold: PORTA_THRESHOLD }

const EMPTY_SCENE = new THREE.Group()

function Pickable({ url, dots, dotsOpts, ...rest }) {
  const { scene } = useGLTF(url)
  useFilterDots(dots ? scene : EMPTY_SCENE, dotsOpts)
  const scenes = useMemo(() => [scene], [scene])
  return <PickableCore scenes={scenes} {...rest} />
}

function PickableCore({ itemId, canPour, scenes, lidScenes, vacumScene, buttonScene, animCfg, mode, resetKey }) {
  const bodyInfo = useRef(null) // ukuran badan toples saja
  const group = useRef(null)
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)

  const info = useRef(null) // { center, size, restY } seluruh barang
  const lidInfo = useRef(null) // sama, khusus tutup (kalau ada)
  const held = useRef(false)
  const pickedAt = useRef(0)
  const dropAt = useRef(0)
  const pointer = useRef(new THREE.Vector2())
  const goal = useRef(new THREE.Vector3())
  const cur = useRef(new THREE.Vector3())
  const quat = useRef(new THREE.Quaternion())
  const holdDist = useRef(1)
  const spin = useRef({ yaw: 0, pitch: 0 })
  const lidOn = useRef(true) // tutup terpasang?
  const lidAnim = useRef(null) // { start, parts: [{ s, y }] }
  const pressT = useRef(0) // progres tekan tamp, 0 sampai 1
  const fit = useRef(null)
  const view = useRef('jar') // 'jar' | 'lid' (hanya bermakna saat tutup dicopot)
  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const tmp = useMemo(
    () => ({
      hit: new THREE.Vector3(),
      plane: new THREE.Plane(),
      v: new THREE.Vector3(),
      r: new THREE.Vector3(),
      t: new THREE.Vector3(),
      c: new THREE.Vector3(),
      axis: new THREE.Vector3(),
      qt: new THREE.Quaternion(),
      qp: new THREE.Quaternion(),
    }),
    []
  )

  // bagian selain tutup
  const jarScenes = useMemo(
    () => (lidScenes ? scenes.filter((s) => !lidScenes.includes(s)) : scenes),
    [scenes, lidScenes]
  )

  // tampilkan/sembunyikan toples dan tutup sesuai keadaan
  const applyVisibility = () => {
    if (!lidScenes) return
    const viewingLid =
      held.current && uiState.inspecting && !lidOn.current && view.current === 'lid'
    jarScenes.forEach((s) => {
      s.visible = !viewingLid
    })
    lidScenes.forEach((s) => {
      s.visible = lidOn.current || viewingLid
    })
    // biji permukaan atas tampil saat tutup dibuka atau sedang dibuka
    const open = !lidOn.current || !!lidAnim.current
    scenes.forEach((s) => s.userData.setOpen?.(open))
  }

  const syncJarUI = () => {
    if (!lidScenes) return
    setUI({ jar: { lidOn: lidOn.current, view: view.current } })
  }

  const resetSpin = () => {
    quat.current.identity()
    spin.current.yaw = 0
    spin.current.pitch = 0
  }

  const jarActions = {
    removeLid: () => startLidRemoval(),
    attachLid: () => {
      if (lidOn.current) return
      lidOn.current = true
      view.current = 'jar'
      resetSpin()
      syncJarUI()
      invalidate()
    },
    setView: (v) => {
      if (view.current === v || (v === 'lid' && lidOn.current)) return
      view.current = v
      resetSpin()
      syncJarUI()
      invalidate()
    },
  }

  const startLidRemoval = () => {
    if (lidAnim.current || !lidOn.current) return
    lidAnim.current = {
      start: performance.now(),
      parts: lidScenes.map((s) => ({ s, pos: s.position.clone() })), // posisi asli
    }
    setUI({ busy: true })
    invalidate()
  }

  // kembalikan posisi asli bagian tutup dan buka kunci
  const stopLidAnim = () => {
    const a = lidAnim.current
    if (!a) return
    a.parts.forEach(({ s, pos }) => {
      s.position.copy(pos)
    })
    lidAnim.current = null
    setUI({ busy: false })
  }

  const updateLidAnim = () => {
    const a = lidAnim.current
    if (!a || !lidInfo.current) return
    const { vacumMs, pauseMs, lidMs, vacumRise, lidRise, dir = UP } = { ...LID_ANIM, ...animCfg }
    const t = performance.now() - a.start
    const delay = vacumScene ? vacumMs + pauseMs : 0 // tanpa vacum, tutup langsung naik
    const k1 = easeInOut(THREE.MathUtils.clamp(t / vacumMs, 0, 1))
    const k2 = easeInOut(THREE.MathUtils.clamp((t - delay) / lidMs, 0, 1))
    const h = lidInfo.current.size.y

    a.parts.forEach(({ s, pos }) => {
      const first = !!vacumScene && s === vacumScene
      const dist = h * ((first ? vacumRise * k1 : 0) + lidRise * k2)
      s.position.copy(pos).addScaledVector(dir, dist)
    })

    if (t >= delay + lidMs) {
      stopLidAnim()
      lidOn.current = false
      view.current = 'jar'
      syncJarUI()
    }
    invalidate()
  }

  // tekan tombol pada tutup (mode lihat, tutup masih terpasang) = copot tutup
  const onButtonClick = (e) => {
    if (e.delta > PICK.tapMove || uiState.busy) return
    if (!(held.current && uiState.inspecting && lidOn.current)) return
    // tombol harus benda terdepan, supaya tidak bisa ditekan tembus dari belakang
    let o = e.intersections[0]?.object
    while (o && o !== buttonScene) o = o.parent
    if (!o) return
    e.stopPropagation()
    startLidRemoval()
  }

  useEffect(() => {
    const measure = (list) => {
      const box = new THREE.Box3()
      list.forEach((s) => {
        s.updateWorldMatrix(true, true)
        box.expandByObject(s)
      })
      return {
        center: box.getCenter(new THREE.Vector3()),
        size: box.getSize(new THREE.Vector3()),
        restY: box.min.y,
      }
    }
    info.current = measure(scenes)
    bodyInfo.current = measure([scenes[0]])
    lidInfo.current = lidScenes ? measure(lidScenes) : null
  }, [scenes, lidScenes])

  // titik kursor/tap pada bidang datar setinggi y
  const hitPlane = (y) => {
    raycaster.setFromCamera(pointer.current, camera)
    tmp.plane.set(new THREE.Vector3(0, 1, 0), -y)
    return raycaster.ray.intersectPlane(tmp.plane, tmp.hit)
  }

  // taruh di meja di (x, z) dunia, dibatasi area meja dan rintangan
  const dropTo = (x, z) => {
    if (POUR_STATE.jarId === itemId) stopPour()
    const i = info.current
    if (!i) return
    const area = TABLE_FULL.isEmpty() ? TABLE_BOX : TABLE_FULL
    if (!area.isEmpty()) {
      const hx = i.size.x / 2 + PICK.margin
      const hz = i.size.z / 2 + PICK.margin
      x = THREE.MathUtils.clamp(x, area.min.x + hx, area.max.x - hx)
      z = THREE.MathUtils.clamp(z, area.min.z + hz, area.max.z - hz)
    }
    const pushed = resolveObstacles(x, z, i.size.x / 2, i.size.z / 2)
    x = pushed.x
    z = pushed.z
    const topY = surfaceY(x, z, i.size.x / 2, i.size.z / 2)
    goal.current.set(x - i.center.x, topY - i.restY, z - i.center.z)
    dropAt.current = lastReleaseAt = performance.now()
    held.current = false
    view.current = 'jar'
    JAR_ACTIONS.current = null
    setUI({ held: false, inspecting: false, jar: null, menu: null, pair: null })
    invalidate()
  }

  const pickUp = (ndc) => {
    pointer.current.copy(ndc)
    held.current = true
    spin.current.yaw = 0
    spin.current.pitch = 0
    view.current = 'jar'
    if (info.current) {
      holdDist.current = BASE_CAM.distanceTo(info.current.center) * PICK.holdDist
    }
    pickedAt.current = performance.now()
    document.body.style.cursor = ''
    JAR_ACTIONS.current = lidScenes ? jarActions : null
      setUI({
        held: true,
        item: itemId ?? null, // TAMBAH
        inspecting: false,
        jar: lidScenes ? { lidOn: lidOn.current, view: 'jar' } : null,
      })
      invalidate()
  }

  // titik tengah permukaan atas benda ini
  const top = () => {
    const box = new THREE.Box3().setFromObject(group.current)
    const c = box.getCenter(new THREE.Vector3())
    raycaster.set(new THREE.Vector3(c.x, box.max.y + 1, c.z), DOWN)
    const hit = raycaster.intersectObject(group.current, true)[0]
    return new THREE.Vector3(c.x, hit ? hit.point.y : box.max.y, c.z)
  }

  const placeOn = (host, { offsetZ = 0, offsetY = 0 } = {}) => {
    const i = info.current
    const p = host.top()
    const hostSize = new THREE.Box3().setFromObject(host.group()).getSize(new THREE.Vector3())
    p.z += hostSize.z * offsetZ
    p.y += i.size.y * offsetY
    goal.current.set(p.x - i.center.x, p.y - i.restY, p.z - i.center.z)
    held.current = false
    dropAt.current = lastReleaseAt = performance.now()
    JAR_ACTIONS.current = null
    setUI({ held: false, inspecting: false, jar: null, menu: null })
    invalidate()
  }

  const dockTo = (machineId) => {
    const spot = DOCKS[itemId].spots[machineId]
    const i = info.current
    goal.current.set(0, 0, 0)
    if (spot) {
      const box = new THREE.Box3().setFromObject(MACHINES.get(machineId))
      const c = box.getCenter(new THREE.Vector3())
      const size = box.getSize(new THREE.Vector3())
      goal.current.set(
        c.x - i.center.x + size.x * spot.x,
        -i.size.y * spot.drop,
        c.z - i.center.z + size.z * spot.forward
      )
    }
    held.current = false
    dropAt.current = lastReleaseAt = performance.now()
    JAR_ACTIONS.current = null
    setUI({ held: false, inspecting: false, jar: null, menu: null })
    invalidate()
  }

  const findTarget = () => {
    raycaster.setFromCamera(pointer.current, camera)
    return Object.keys(INTERACTIONS[itemId] ?? {}).find(
      (id) =>
        !PLACED.has(id) &&
        ITEMS.has(id) &&
        raycaster.intersectObject(ITEMS.get(id).group(), true).length > 0
    )
  }

  // target yang sudah terisi (timbangan atau gelasnya) di bawah kursor
  const findOccupied = () => {
    raycaster.setFromCamera(pointer.current, camera)
    return [...PLACED].find((pair) =>
      pair.some(
        (id) => ITEMS.has(id) && raycaster.intersectObject(ITEMS.get(id).group(), true).length > 0
      )
    )?.[0]
  }

  // pasangan alat/wadah di bawah kursor (berlaku dua arah)
  const findUse = () => {
    raycaster.setFromCamera(pointer.current, camera)
    for (const pair of DISTRIBUTE.pairs) {
      const other = itemId === pair.tool ? pair.target : itemId === pair.target ? pair.tool : null
      if (!other || !pair.ready() || !ITEMS.has(other)) continue
      if (pair.target === 'porta' && PORTA.filter) continue
      if (raycaster.intersectObject(ITEMS.get(other).group(), true).length > 0) {
        return { otherId: other, pair }
      }
    }
    return null
  }

  // mesin terdepan di bawah kursor
  const findMachine = () => {
    raycaster.setFromCamera(pointer.current, camera)
    let best = null
    MACHINES.forEach((machine, id) => {
      const hit = raycaster.intersectObject(machine, true)[0]
      if (hit && (!best || hit.distance < best.distance)) best = { id, distance: hit.distance }
    })
    return best?.id
  }

  const startPour = () => {
    const mug = ITEMS.get(POUR.guest)?.group()
    if (!mug) return
    const box = new THREE.Box3().setFromObject(mug)
    const size = box.getSize(new THREE.Vector3())
    const c = box.getCenter(new THREE.Vector3())
    POUR_STATE.from.set(c.x + size.x * POUR.side, box.max.y + size.y * POUR.height, c.z)
    POUR_STATE.to.set(c.x + size.x * POUR.endShift, box.min.y + size.y * 0.4, c.z)
    const tiltQ = new THREE.Quaternion().setFromAxisAngle(TILT_AXIS, THREE.MathUtils.degToRad(POUR.tiltDeg))
    const inward = new THREE.Vector3(0, -1, 0).applyQuaternion(tiltQ)
    POUR_STATE.start
      .copy(POUR_STATE.from)
      .addScaledVector(inward, (bodyInfo.current?.size.x ?? size.x) * POUR.startIn)
          // maju keluar dari mulut = kebalikan arah ke dalam toples
    POUR_STATE.out
      .copy(POUR_STATE.from)
      .addScaledVector(inward, -(bodyInfo.current?.size.x ?? size.x) * POUR.forward)
    POUR_STATE.beanSize = scenes.find((s) => s.userData.beanSize)?.userData.beanSize ?? size.x * 0.15
    POUR_STATE.jarId = itemId
    POUR_STATE.target = 'mug'
    setUI({ menu: null })
    invalidate()
  }

  const startHopperPour = () => {
    const b = bodyInfo.current
    if (!HOPPER.funnel || !b) return
    const box = new THREE.Box3().setFromObject(HOPPER.funnel)
    const size = box.getSize(new THREE.Vector3())
    const c = box.getCenter(new THREE.Vector3())

    POUR_STATE.from.set(c.x + size.x * HOPPER.side, box.max.y + b.size.y * HOPPER.height, c.z)
    POUR_STATE.to.set(c.x + size.x * HOPPER.endShift, box.min.y + size.y * 0.4, c.z)
    const tiltQ = new THREE.Quaternion().setFromAxisAngle(TILT_AXIS, THREE.MathUtils.degToRad(POUR.tiltDeg))
    const inward = new THREE.Vector3(0, -1, 0).applyQuaternion(tiltQ)
    POUR_STATE.start.copy(POUR_STATE.from).addScaledVector(inward, b.size.x * POUR.startIn)
    POUR_STATE.out.copy(POUR_STATE.from).addScaledVector(inward, -b.size.x * POUR.forward)
    POUR_STATE.start.y += b.size.y * HOPPER.startUp
    POUR_STATE.out.y += b.size.y * HOPPER.outUp

    POUR_STATE.target = 'hopper'
    POUR_STATE.jarId = itemId
    setUI({ menu: null })
    invalidate()
  }

  useEffect(() => {
    if (!itemId) return
    ITEMS.set(itemId, {
      isOpen: () => !!lidScenes && !lidOn.current,
      group: () => group.current,
      top,
      placeOn,
      pickUp: (x, y) => {
        setPointer(x, y)
        pickUp(pointer.current)
      },
      dockTo,
      enterPair: (x, y) => {
      setPointer(x, y)
      held.current = true
      spin.current.yaw = 0
      spin.current.pitch = 0
      pickedAt.current = performance.now()
      if (info.current) holdDist.current = BASE_CAM.distanceTo(info.current.center) * PICK.holdDist
      invalidate()
    },
    leavePair: () => {
      goal.current.set(0, 0, 0) // kembali ke tempat semula
      held.current = false
      dropAt.current = lastReleaseAt = performance.now()
      invalidate()
    },
    })
    return () => ITEMS.delete(itemId)
  })

  const setPointer = (clientX, clientY) => {
    const r = gl.domElement.getBoundingClientRect()
    pointer.current.set(
      ((clientX - r.left) / r.width) * 2 - 1,
      -((clientY - r.top) / r.height) * 2 + 1
    )
  }

  // keluar mode bermain saat sedang memegang: taruh di tempat terakhir
  useEffect(() => {
    if (mode !== 'move' && held.current && group.current && info.current) {
      const g = group.current
      dropTo(g.position.x + info.current.center.x, g.position.z + info.current.center.z)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode])

  // reset ke posisi semula (tutup ikut terpasang lagi)
  useEffect(() => {
    stopLidAnim()
    held.current = false
    lidOn.current = true
    view.current = 'jar'
    JAR_ACTIONS.current = null
    PLACED.clear()
    setUI({ held: false, inspecting: false, jar: null, menu: null, focus: null, bean: false, pair: null })
    goal.current.set(0, 0, 0)
    invalidate()
    stopPour()
    POUR_STATE.grams = 0
    HOPPER.grams = 0
    PORTA.grams = 0   // TAMBAH
    PORTA.smooth = 0
    PORTA.level = 0
    PORTA.packed = 0
    PORTA.filter = false
    MILK_CUP.level = 0
    MILK_POUR.on = false
    STEAM.on = false
    STEAM.holding = false
    STEAM.heat = 0
    CUP.milk = 0
    LATTE.on = false
    GRIND.on = false  // TAMBAH
    GRIND.loss = null
    BREW.on = false
    CUP.level = 0
    CUP.coffee = 0
    if (DOCKS[itemId]) DOCKS[itemId].at = 'machine1'
  }, [resetKey, invalidate])

  useEffect(() => () => stopLidAnim(), [])

  useEffect(() => {
    const el = gl.domElement
    let down = null

    let pourTimer = null
    let didPour = false
    let pourStart = null

    const pDown = (e) => {
      didPour = false
      if (e.button !== 0 || !held.current) return
      if (uiState.pair && itemId === uiState.pair.tool) setPointer(e.clientX, e.clientY)

      // mode urai: tahan klik di portafilter = weiss mengaduk
      if (uiState.pair && itemId === uiState.pair.target) {
        if (uiState.busy) return
        setPointer(e.clientX, e.clientY)
        raycaster.setFromCamera(pointer.current, camera)
        if (raycaster.intersectObject(group.current, true).length > 0) {
          STIR.on = true
          invalidate()
        }
        return
      }
      if (uiState.inspecting || uiState.busy) return
      setPointer(e.clientX, e.clientY)

      let start = null
      if (canPour && !lidOn.current && PLACED.get(POUR.host) === POUR.guest && findOccupied() === POUR.host) {
        start = startPour // toples ke mug2
      } else if (itemId === POUR.guest && LID2.open && POUR_STATE.grams > 0 && findMachine() === 'machine2') {
        start = startHopperPour // mug2 ke corong
      }

      if (!start && itemId === 'milkcup' && STEAM.on && MILK_CUP.level > 0 && PIPE_REF.box) {
        raycaster.setFromCamera(pointer.current, camera)
        if (raycaster.ray.intersectsBox(PIPE_REF.box)) {
          start = () => {
            STEAM.holding = true
            invalidate()
          }
        }
      }

      if (!start) return

      pourStart = { x: e.clientX, y: e.clientY }
      pourTimer = setTimeout(() => {
        didPour = true
        start()
      }, POUR.holdMs)
    }

    const pMove = (e) => {
      if (!pourStart || didPour) return
      if (Math.hypot(e.clientX - pourStart.x, e.clientY - pourStart.y) > PICK.tapMove * 2) {
        clearTimeout(pourTimer)
      }
    }
    const pUp = () => {
      if (STIR.on) invalidate() // supaya tekanan berikutnya bisa mulai dari awal
      STIR.on = false
      clearTimeout(pourTimer)
      pourStart = null
      if (itemId && POUR_STATE.jarId === itemId) {
        stopPour()
        invalidate()
      }
      if (itemId === 'milkcup' && STEAM.holding) {
        STEAM.holding = false
        invalidate()
      }
    }
    const noMenu = (e) => e.preventDefault() // cegah menu tahan-lama di HP

    el.addEventListener('pointerdown', pDown)
    el.addEventListener('contextmenu', noMenu)
    window.addEventListener('pointermove', pMove)
    window.addEventListener('pointerup', pUp)
    window.addEventListener('pointercancel', pUp)

    const onMove = (e) => {
      if ((e.pointerType !== 'mouse' && !STIR.on) || !held.current) return
      setPointer(e.clientX, e.clientY)
      invalidate()
    }
    const onDown = (e) => {
      down = { x: e.clientX, y: e.clientY }
    }
    const onClick = (e) => {
      if (didPour) return // klik setelah menuang diabaikan
      const viewing = uiState.focus?.machine
      if (viewing && held.current) {
        if (performance.now() - pickedAt.current < 250) return
        if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > PICK.tapMove) return
        if (uiState.menu) return setUI({ menu: null })
        setPointer(e.clientX, e.clientY)
        if (findMachine() === viewing) openFocusMenu(viewing, true, itemId)
        return
      }
      if (uiState.inspecting || uiState.focus?.isMachine) return
      if (!held.current || performance.now() - pickedAt.current < 250) return
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > PICK.tapMove) return
      if (uiState.menu) return setUI({ menu: null })
      setPointer(e.clientX, e.clientY)
      const occupied = findOccupied()
      if (occupied) return uiState.focus ? undefined : openPlacedMenu(occupied, true)
      const use = findUse() // BARU: urai gumpalan
      if (use) return openUseMenu(use)
      const target = findTarget()
      if (target) return openPlaceMenu(itemId, target)
      const machineId = uiState.focus ? null : findMachine()
      if (machineId) {
        const dock = DOCKS[itemId]
        if (dock && machineId in dock.spots) return openDockMenu(itemId, machineId)
        return openMachineMenu(machineId, true)
      }
      const i = info.current
      if (!i) return
      const p = hitPlane(TABLE_BOX.isEmpty() ? i.restY : TABLE_BOX.max.y)
      if (p) dropTo(p.x, p.z)
    }

    let spinDrag = null
    const sDown = (e) => {
      if (STIR.on || uiState.busy || !(uiState.inspecting && held.current)) return
    spinDrag = { id: e.pointerId, x: e.clientX, y: e.clientY }
  }
  const sMove = (e) => {
    if (uiState.busy) spinDrag = null
    if (!spinDrag || e.pointerId !== spinDrag.id) return
      spin.current.yaw += (e.clientX - spinDrag.x) * PICK.spinSpeed
      spin.current.pitch += (e.clientY - spinDrag.y) * PICK.spinSpeed
      spinDrag.x = e.clientX
      spinDrag.y = e.clientY
      invalidate()
    }
    const sUp = (e) => {
      if (spinDrag && e.pointerId === spinDrag.id) spinDrag = null
    }
    el.addEventListener('pointerdown', sDown)
    window.addEventListener('pointermove', sMove)
    window.addEventListener('pointerup', sUp)
    window.addEventListener('pointercancel', sUp)
    window.addEventListener('pointermove', onMove)
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('click', onClick)
    return () => {
      el.removeEventListener('pointerdown', sDown)
      window.removeEventListener('pointermove', sMove)
      window.removeEventListener('pointerup', sUp)
      window.removeEventListener('pointercancel', sUp)
      window.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('click', onClick)
      pUp()
      el.removeEventListener('pointerdown', pDown)
      el.removeEventListener('contextmenu', noMenu)
      window.removeEventListener('pointermove', pMove)
      window.removeEventListener('pointerup', pUp)
      window.removeEventListener('pointercancel', pUp)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, camera, invalidate])

  useFrame((_, delta) => {
    const g = group.current
    const base = info.current
    if (!g || !base) return
    const d = Math.min(delta, 0.05)
    // filter terpasang: animasi lalu menempel di portafilter
    if (itemId === 'filter' && PORTA.filter && STIR_REF.powder && ITEMS.has('porta')) {
      if (!fit.current) fit.current = { t: 0, from: cur.current.clone(), fromQ: quat.current.clone() }
      const f = fit.current
      const S = STIR_TMP
      const p = STIR_REF.powder
      ITEMS.get('porta').group().getWorldQuaternion(S.q)
      p.getWorldPosition(S.p)
      S.up.set(0, 1, 0).applyQuaternion(S.q)

      const s = FILTER_FIT.scale
      const seat = tmp.t
        .copy(S.p)
        .addScaledVector(S.up, p.scale.y / 2 + base.size.y * s * (0.5 + FILTER_FIT.gap))
        .sub(base.center)
      const above = tmp.v.copy(seat).addScaledVector(S.up, base.size.x * FILTER_FIT.lift)

      if (f.t < 1) {
        f.t = Math.min(1, f.t + d / FILTER_FIT.duration)
        invalidate()
      }
      const toAbove = easeInOut(Math.min(1, f.t * 2))
      const down = easeInOut(Math.max(0, f.t * 2 - 1))
      if (f.t < 0.5) cur.current.lerpVectors(f.from, above, toAbove)
      else cur.current.lerpVectors(above, seat, down)

      quat.current.slerpQuaternions(f.fromQ, S.q, toAbove)
      goal.current.copy(cur.current)
      g.quaternion.copy(quat.current)
      g.scale.setScalar(THREE.MathUtils.lerp(1, s, toAbove))
      tmp.c.copy(base.center).multiplyScalar(g.scale.x).applyQuaternion(quat.current)
      g.position.copy(base.center).add(cur.current).sub(tmp.c)
      return
    }
    fit.current = null
    g.scale.setScalar(1)
    let tiltAngle = 0
    const pair = uiState.pair
    const role =
      held.current && pair ? (itemId === pair.target ? 'target' : itemId === pair.tool ? 'tool' : null) : null
    const insp = uiState.inspecting && held.current && role !== 'tool' // weiss tidak ikut pose "lihat"
    const toolDist = role === 'tool'
      ? INSPECT.planeDist * (pair.tool.startsWith('milk') ? MILK_POUR.toolDist : DISTRIBUTE.toolDist)
      : 0
    const holding = role === 'tool' && STIR.on && !!STIR_REF.powder && ITEMS.has(pair.target)
    const stirring = holding && pair.tool === 'weiss'
    const leveling = holding && pair.tool === 'distribution'
    const pressing = holding && pair.tool === 'tamp'

    // saat melihat tutup, yang dipusatkan dan diputar adalah tutupnya
    const viewingLid = insp && !!lidScenes && !lidOn.current && view.current === 'lid'
    const i = viewingLid && lidInfo.current ? lidInfo.current : base

    updateLidAnim()
    applyVisibility()

    if (held.current) {
      if (insp) {
        // mode lihat: tepat di tengah layar, ukuran menyesuaikan layar
        const radius = i.size.length() / 2
        const fov = THREE.MathUtils.degToRad(camera.fov)
        const half = Math.tan(fov / 2) * Math.min(1, camera.aspect)
        const fill = IS_TOUCH ? (PICK.inspectFillMobile ?? PICK.inspectFill) : PICK.inspectFill
        const dist = (radius / (half * fill)) * (pair?.tool.startsWith('milk') ? MILK_POUR.zoomOut : 1)
        camera.getWorldDirection(tmp.v)
        tmp.t.copy(camera.position).addScaledVector(tmp.v, dist)
        goal.current.set(tmp.t.x - i.center.x, tmp.t.y - i.center.y, tmp.t.z - i.center.z)
        INSPECT.planeDist = dist + radius * 1.2
      } else if (IS_TOUCH) {
        // HP: posisi tetap di depan kamera, sedikit ke kanan-bawah
        const near = uiState.focus ? FOCUS.holdScale : 1
        const dist = toolDist || camera.position.distanceTo(i.center) * PICK.mobileDist * near
        camera.getWorldDirection(tmp.v)
        tmp.r.crossVectors(tmp.v, UP).normalize() // kanan kamera
        tmp.axis.crossVectors(tmp.r, tmp.v).normalize() // atas kamera
        tmp.t
          .copy(camera.position)
          .addScaledVector(tmp.v, dist)
          .addScaledVector(tmp.r, dist * PICK.mobileRight)
          .addScaledVector(tmp.axis, -dist * PICK.mobileDown)
        goal.current.set(tmp.t.x - i.center.x, tmp.t.y - i.center.y, tmp.t.z - i.center.z)
      } else {
        // PC: orbit di bola sekitar kamera
        const near = uiState.focus ? FOCUS.holdScale : 1
        raycaster.setFromCamera(pointer.current, camera)
        const dir = raycaster.ray.direction
        tmp.t.copy(camera.position).addScaledVector(dir, toolDist || holdDist.current * near)

        // geseran ikut diskalakan supaya posisinya di layar tetap sama
        const big = Math.max(i.size.x, i.size.y, i.size.z) * near
        tmp.r.setFromMatrixColumn(camera.matrixWorld, 0).normalize()
        tmp.axis.setFromMatrixColumn(camera.matrixWorld, 1).normalize()
        tmp.t
          .addScaledVector(tmp.r, big * PICK.holdRight)
          .addScaledVector(tmp.axis, -big * PICK.holdDown)

        goal.current.set(tmp.t.x - i.center.x, tmp.t.y - i.center.y, tmp.t.z - i.center.z)

        const restPitch = Math.asin(tmp.v.copy(i.center).sub(camera.position).normalize().y)
        tiltAngle = (Math.asin(dir.y) - restPitch) * PICK.tilt
      }
    }

    // rotasi: berputar di sumbu kanan kamera
    tmp.axis.setFromMatrixColumn(camera.matrixWorld, 0).normalize()
    tmp.qt.setFromAxisAngle(tmp.axis, tiltAngle)
    if (insp) {
      tmp.qt.setFromAxisAngle(UP, spin.current.yaw)
      tmp.qp.setFromAxisAngle(tmp.axis, spin.current.pitch)
      tmp.qt.premultiply(tmp.qp)
    }

    // pose menuang: menimpa posisi dan rotasi pegang
    const pouring = !!itemId && POUR_STATE.jarId === itemId && held.current
    if (pouring && bodyInfo.current) {
      const b = bodyInfo.current
      tmp.qt.setFromAxisAngle(TILT_AXIS, THREE.MathUtils.degToRad(POUR.tiltDeg))
      // bibir toples relatif terhadap pusat putaran
      tmp.t
        .set(b.center.x - b.size.x / 2, b.center.y + b.size.y / 2, b.center.z)
        .sub(base.center)
        .applyQuaternion(tmp.qt)
      goal.current.copy(POUR_STATE.from).sub(tmp.t).sub(base.center)
    }

    if (stirring) {
      const S = STIR_TMP
      const p = STIR_REF.powder
      ITEMS.get(pair.target).group().getWorldQuaternion(S.q) // arah portafilter sekarang
      p.getWorldPosition(S.p)
      S.up.set(0, 1, 0).applyQuaternion(S.q)
      S.ex.set(1, 0, 0).applyQuaternion(S.q)
      S.ez.set(0, 0, 1).applyQuaternion(S.q)

      STIR.t += d
      const a = STIR.t * STIR.speed
      const breathe = 0.5 + 0.5 * Math.sin(STIR.t * STIR.breathe)
      const r = p.scale.x * THREE.MathUtils.lerp(STIR.radiusMin, STIR.radiusMax, breathe)

      // pusat weiss: di atas permukaan bubuk, berputar di bidang portafilter
      S.p
        .addScaledVector(S.up, p.scale.y / 2 + base.size.y * (0.5 + STIR.gap))
        .addScaledVector(S.ex, Math.cos(a) * r)
        .addScaledVector(S.ez, Math.sin(a) * r)
      goal.current.copy(S.p).sub(base.center)

      // terbalik 180 derajat, mengikuti arah portafilter
      S.flip.setFromAxisAngle(STIR_AXIS, THREE.MathUtils.degToRad(STIR.flipDeg))
      tmp.qt.copy(S.q).multiply(S.flip)

      // bubuk merata: 1 detik per gram, hanya dihitung kalau weiss sudah sampai
      if (cur.current.distanceTo(goal.current) < base.size.y * 0.3) {
        PORTA.smooth = Math.min(1, PORTA.smooth + d / (Math.max(PORTA.grams, 0.1) * STIR.secPerGram))
      }
    }

    if (leveling) {
      const S = STIR_TMP
      const p = STIR_REF.powder
      ITEMS.get(pair.target).group().getWorldQuaternion(S.q)
      p.getWorldPosition(S.p)
      S.up.set(0, 1, 0).applyQuaternion(S.q)

      // diam di tengah, tepat di atas bubuk
      S.p.addScaledVector(S.up, p.scale.y / 2 + base.size.y * (0.5 + LEVEL.gap))
      goal.current.copy(S.p).sub(base.center)

      // waktu baru dihitung kalau alat sudah sampai
      const arrived = cur.current.distanceTo(goal.current) < base.size.y * 0.3
      if (arrived) {
        STIR.t += d
        if (PORTA.level < 1) {
          const duration = (Math.max(PORTA.grams, 0.1) * STIR.secPerGram) / LEVEL.speedUp
          PORTA.level = Math.min(1, PORTA.level + d / duration)
          invalidate()
        }
      }

      // ikut arah portafilter, berputar di sumbu tegaknya
      S.flip.setFromAxisAngle(UP, STIR.t * LEVEL.spin)
      tmp.qp.setFromAxisAngle(STIR_AXIS, THREE.MathUtils.degToRad(LEVEL.flipDeg))
      tmp.qt.copy(S.q).multiply(S.flip).multiply(tmp.qp)
    }

    if (itemId === 'tamp') {
      const handle = scenes[0] // tamp1 = gagang
      if (handle.userData.baseY === undefined) handle.userData.baseY = handle.position.y
      let push = 0

      if (pressing) {
        const S = STIR_TMP
        const p = STIR_REF.powder
        ITEMS.get(pair.target).group().getWorldQuaternion(S.q)
        p.getWorldPosition(S.p)
        S.up.set(0, 1, 0).applyQuaternion(S.q)
        S.p.addScaledVector(S.up, p.scale.y / 2 + base.size.y * (0.5 + TAMP.gap))
        goal.current.copy(S.p).sub(base.center)
        tmp.qt.copy(S.q)

        // mulai menekan setelah tamp sampai di atas bubuk
        const arrived = cur.current.distanceTo(goal.current) < base.size.y * 0.05
        if (pressT.current > 0 || arrived) {
          if (pressT.current < 1) {
            pressT.current = Math.min(1, pressT.current + d / TAMP.duration)
            invalidate()
          }
          push = Math.sin(pressT.current * Math.PI) // turun lalu naik, sekali
          // hanya bisa bertambah, jadi tekanan berikutnya tidak mengurangi lagi
          PORTA.packed = Math.max(PORTA.packed, Math.min(1, pressT.current * 2))
        }
      } else {
        pressT.current = 0
      }

      handle.position.y = handle.userData.baseY - base.size.y * TAMP.travel * push
    }

        let milkFlow = false
    const milking =
      role === 'tool' && pair.tool === 'milk' && STIR.on &&
      ITEMS.has(pair.target) && !!MILK_REF.liquid && !!lidInfo.current
    if (milking) {
      const L = MILK_REF.liquid
      const cup = ITEMS.get(pair.target).group()
      cup.updateWorldMatrix(true, false)
      const mouth = cup.localToWorld(tmp.t.copy(L.userData.rim))
      mouth.x += L.userData.radius * MILK_POUR.side
      mouth.y += L.userData.depth * MILK_POUR.height

      // tutup menghadap kiri, lalu karton dimiringkan ke arah cup
      tmp.qt.setFromAxisAngle(TILT_AXIS, THREE.MathUtils.degToRad(MILK_POUR.tilt))
      tmp.qp.setFromAxisAngle(UP, -Math.PI / 2)
      tmp.qt.multiply(tmp.qp)

      // posisikan bagian tutup tepat di titik tuang
      tmp.v.copy(lidInfo.current.center).sub(base.center).applyQuaternion(tmp.qt)
      goal.current.copy(mouth).sub(base.center).sub(tmp.v)

      const arrived =
        cur.current.distanceTo(goal.current) < base.size.y * 0.05 &&
        quat.current.angleTo(tmp.qt) < 0.15
      if (arrived && !lidOn.current && MILK_CUP.level < 1) {
        MILK_CUP.level = Math.min(1, MILK_CUP.level + d / MILK_POUR.duration)
        milkFlow = true
        invalidate()
      }
    }

    const steaming =
      itemId === 'milkcup' && held.current && STEAM.on && STEAM.holding &&
      !!PIPE_REF.tip && !!MILK_REF.liquid
        if (steaming) {
      const L = MILK_REF.liquid.userData

      // miring mengikuti pipa, lalu diputar supaya bagian lancip ke mesin
      tmp.qp.setFromUnitVectors(UP, PIPE_REF.dir)
      tmp.qt.identity().slerp(tmp.qp, STEAM.tilt)
      const yaw = THREE.MathUtils.degToRad(STEAM.yaw)
      tmp.qp.setFromAxisAngle(UP, yaw)
      tmp.qt.multiply(tmp.qp)

      // titik di dalam cup (dekat dinding) yang ditempelkan ke ujung pipa
      tmp.v
        .set(-PIPE_REF.dir.x, 0, -PIPE_REF.dir.z)
        .normalize()
        .applyAxisAngle(UP, THREE.MathUtils.degToRad(STEAM.wallAngle) - yaw)
        .multiplyScalar(L.radius * STEAM.wall)
        .add(L.rim)
      tmp.v.y -= base.size.y * STEAM.insert

      tmp.v.sub(base.center).applyQuaternion(tmp.qt)
      goal.current.copy(PIPE_REF.tip).sub(base.center).sub(tmp.v)

      if (STEAM.heat < STEAM.duration) {
        if (cur.current.distanceTo(goal.current) < base.size.y * 0.08) STEAM.heat += d
        invalidate()
      }
    }

    let latteFlow = false
    const latte =
      role === 'tool' && pair.tool === 'milkcup' && STIR.on &&
      ITEMS.has(pair.target) && !!BREW_REF.cup && !!MILK_REF.liquid
    if (itemId === 'milkcup' && !latte) {
      // klik dilepas
      ART.last = null
      ART.current = null
      ART.wait = false
      ART.ready = false
      ART.group = null
    }
    if (latte) {
      const surf = BREW_REF.cup
      const L = surf.userData
      surf.updateWorldMatrix(true, false)
      const ratio = THREE.MathUtils.lerp(1, CUP_FILL.radiusTop / CUP_FILL.radius, CUP.level)
      const foam = CUP.level >= ART.startAt - 0.001
      const mouth = tmp.t
      surf.localToWorld(LATTE.to.set(0, 0.5, 0))

      if (foam) {
        // titik tuang mengikuti kursor di permukaan mug
        raycaster.setFromCamera(pointer.current, camera)
        tmp.v.set(0, 1, 0).transformDirection(surf.matrixWorld)
        tmp.plane.setFromNormalAndCoplanarPoint(tmp.v, LATTE.to)
        if (raycaster.ray.intersectPlane(tmp.plane, tmp.hit)) {
          surf.worldToLocal(tmp.hit)
          ART.target.set(tmp.hit.x / ratio, tmp.hit.z / ratio).clampLength(0, ART.limit)
        }
        if (!ART.last) ART.point.copy(ART.target)
        else ART.point.lerp(ART.target, 1 - Math.exp(-ART.smooth * d))
        surf.localToWorld(LATTE.to.set(ART.point.x * ratio, 0.5, ART.point.y * ratio))
        mouth.copy(LATTE.to)
        mouth.y += L.height * ART.height
      } else {
        const mug = ITEMS.get(pair.target).group()
        mug.updateWorldMatrix(true, false)
        mug.localToWorld(mouth.copy(L.rim))
        mouth.x += L.radius * LATTE.side
        mouth.y += L.height * LATTE.height
      }

      // corot menghadap kiri, lalu dimiringkan ke arah mug
      tmp.qt.setFromAxisAngle(TILT_AXIS, THREE.MathUtils.degToRad(LATTE.tilt))
      tmp.qp.setFromAxisAngle(UP, Math.PI)
      tmp.qt.multiply(tmp.qp)
      tmp.v.copy(MILK_REF.liquid.userData.spout).sub(base.center).applyQuaternion(tmp.qt)
      goal.current.copy(mouth).sub(base.center).sub(tmp.v)

      if (
        cur.current.distanceTo(goal.current) < base.size.y * 0.15 &&
        quat.current.angleTo(tmp.qt) < 0.2
      ) {
        ART.ready = true
      }

      const left = foam ? 1 - CUP.level : ART.startAt - CUP.level
      const rate = foam ? (1 - ART.startAt) / ART.seconds : 1 / LATTE.duration
      const add = ART.wait ? 0 : Math.max(0, Math.min(d * rate, left, MILK_CUP.level))
      const flowing = ART.ready && add > 0

      if (foam && !ART.wait) pourFoam(ART.point.x, ART.point.y, d, flowing)

      if (flowing) {
        CUP.level += add
        CUP.milk += add
        MILK_CUP.level -= add
        if (MILK_CUP.level <= 0.001) {
          MILK_CUP.level = 0
          STEAM.heat = 0
        }
        latteFlow = true
        // sampai 2/3: berhenti dulu, tunggu dilepas
        if (!foam && CUP.level >= ART.startAt - 0.001) ART.wait = true
      }
      invalidate()
    }

    const dampPos = stirring || leveling || pressing || milking || steaming || latte ? STIR.damp : PICK.damp

    const damp = pouring ? POUR.damp : PICK.damp

    const k = 1 - Math.exp(-dampPos * d)
    quat.current.slerp(tmp.qt, k)

    // posisi: damp offset, lalu kompensasi supaya rotasi berpusat di tengah barang
    cur.current.x = THREE.MathUtils.damp(cur.current.x, goal.current.x, dampPos, d)
    cur.current.y = THREE.MathUtils.damp(cur.current.y, goal.current.y, dampPos, d)
    cur.current.z = THREE.MathUtils.damp(cur.current.z, goal.current.z, dampPos, d)

    g.quaternion.copy(quat.current)
    tmp.c.copy(i.center).applyQuaternion(quat.current)
    g.position.copy(i.center).add(cur.current).sub(tmp.c)

    if (itemId === 'milk') {
      MILK_POUR.on = milkFlow
      if (milkFlow) {
        g.updateWorldMatrix(true, false)
        g.localToWorld(MILK_POUR.from.copy(lidInfo.current.center))
      }
    }

    if (itemId === 'milkcup') {
      LATTE.on = latteFlow
      if (latteFlow) {
        g.updateWorldMatrix(true, false)
        g.localToWorld(LATTE.from.copy(MILK_REF.liquid.userData.spout))
      }
    }

    if (pouring) {
      POUR_STATE.ready =
        cur.current.distanceTo(goal.current) < bodyInfo.current.size.y * 0.08 &&
        quat.current.angleTo(tmp.qt) < 0.15
    }

    if (
      cur.current.distanceTo(goal.current) > 1e-4 ||
      quat.current.angleTo(tmp.qt) > 1e-4
    ) {
      invalidate()
    }
  })

  return (
    <group
      ref={group}
      onPointerOver={() => {
        if (mode === 'move' && !held.current) document.body.style.cursor = 'pointer'
      }}
      onPointerOut={() => {
        document.body.style.cursor = ''
      }}
      onClick={(e) => {
        if (itemId === 'filter' && PORTA.filter) return // klik tembus ke portafilter
        if (uiState.bean || performance.now() - lastBeanAt < 300) return
        if (performance.now() - dropAt.current < 300) return
        const at = DOCKS[itemId]?.at
        if (at && uiState.focus?.machine === at && !uiState.held) {
          if (e.delta > PICK.tapMove) return
          e.stopPropagation()
          return uiState.menu ? setUI({ menu: null }) : openFocusMenu(at)
        }
        if (uiState.held || uiState.focus?.isMachine) return
        if (mode !== 'move' || held.current || e.delta > PICK.tapMove) return
        e.stopPropagation()
        if (uiState.menu) return setUI({ menu: null })
        if (DOCKS[itemId]?.at) return uiState.focus ? undefined : openMachineMenu(DOCKS[itemId].at)
        const hostId = hostOf(itemId)
        if (hostId) return openPlacedMenu(hostId)
        pickUp(e.pointer)
      }}
    >
      {scenes.map((s) => (
        <primitive
          key={s.uuid}
          object={s}
          onClick={s === buttonScene ? onButtonClick : undefined}
        />
      ))}
    </group>
  )
}

function buildCupLiquid(mug) {
  mug.updateWorldMatrix(true, true)
  const box = new THREE.Box3().setFromObject(mug)
  const size = box.getSize(new THREE.Vector3())

  // ambil titik-titik di bibir mug (5% paling atas)
  const rim = new THREE.Box3()
  const v = new THREE.Vector3()
  mug.traverse((o) => {
    if (!o.isMesh) return
    const pos = o.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld)
      if (v.y > box.max.y - size.y * 0.05) rim.expandByPoint(v)
    }
  })
  const c = rim.getCenter(new THREE.Vector3())
  const rimSize = rim.getSize(new THREE.Vector3())

  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 1, 32),
    new THREE.MeshStandardMaterial({ roughness: 0.15, transparent: true })
  )
  const r = Math.min(rimSize.x, rimSize.z) * CUP_FILL.radius
  mesh.scale.set(r, 0.001, r)
  mesh.userData.floor = box.min.y + size.y * CUP_FILL.floor
  mesh.userData.depth = size.y * (CUP_FILL.latte - CUP_FILL.floor)
  mesh.userData.radius = r
  mesh.userData.height = size.y
  mesh.userData.rim = new THREE.Vector3(c.x, box.max.y, c.z)
  mesh.userData.base = mesh.geometry.attributes.position.array.slice()
  mesh.position.set(c.x + size.x * CUP_FILL.x, mesh.userData.floor, c.z + size.z * CUP_FILL.z)
  mesh.raycast = NO_RAYCAST
  mesh.visible = false
  return mesh
}

function Mug(props) {
  const { scene } = useGLTF(MUG_URL)
  const liquid = useMemo(() => {
    const mesh = buildCupLiquid(scene)
    mesh.add(createArtDisc())
    return mesh
  }, [scene])
  const scenes = useMemo(() => [scene, liquid], [scene, liquid])
  const colors = useMemo(
    () => [BREW.waterColor, BREW.coffeeColor, LATTE.color].map((c) => new THREE.Color(c)),
    []
  )

  useEffect(() => {
    BREW_REF.cup = liquid
  }, [liquid])

  useFrame(() => {
    const h = liquid.userData.depth * CUP.level
    liquid.visible = CUP.level > 0
    liquid.scale.y = Math.max(h, 0.001)
    liquid.position.y = liquid.userData.floor + h / 2

    // mug melebar ke atas, jadi permukaan cairan ikut melebar
    const ratio = THREE.MathUtils.lerp(1, CUP_FILL.radiusTop / CUP_FILL.radius, CUP.level)
    const pos = liquid.geometry.attributes.position
    const base = liquid.userData.base
    for (let i = 0; i < pos.count; i++) {
      const k = base[i * 3 + 1] > 0 ? ratio : 1
      pos.setXYZ(i, base[i * 3] * k, base[i * 3 + 1], base[i * 3 + 2] * k)
    }
    pos.needsUpdate = true

    const disc = liquid.children[0]
    if (CUP.level <= 0 && ART.blobs.length) {
      ART.blobs.length = 0
      ART.dirty = true
    }
    disc.scale.set(ratio, 1, ratio)
    disc.visible = ART.blobs.length > 0
    if (ART.dirty) {
      drawArt(disc)
      ART.dirty = false
    }

    const noMilk = CUP.level - CUP.milk
    const coffeeMix = noMilk > 0 ? CUP.coffee / noMilk : 0
    const milkMix = CUP.level > 0 ? Math.min(1, CUP.milk / CUP.level / LATTE.fullAt) : 0
    liquid.material.color.lerpColors(colors[0], colors[1], coffeeMix).lerp(colors[2], milkMix)
    liquid.material.opacity = Math.max(0.5 + 0.5 * coffeeMix, milkMix > 0 ? 1 : 0)
  })

  return <PickableCore scenes={scenes} {...props} />
}

const SCALES_DISPLAY = {
  face: 'atas',     // 'atas' = permukaan atas, 'depan' = sisi tegak depan
  width: 0.34,      // x lebar timbangan
  padX: 0.1,        // jarak dari tepi kiri, x lebar timbangan
  padZ: 0.07,       // jarak dari tepi depan (khusus 'atas'), x kedalaman
  color: '#ffffff',
}

function buildScalesDisplay(scales) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 112
  const ctx = canvas.getContext('2d')
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4

  const setText = (text) => {
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = SCALES_DISPLAY.color
    ctx.font = 'bold 96px "Courier New", monospace'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 4, canvas.height / 2)
    texture.needsUpdate = true
  }
  setText('00.0')

  scales.updateWorldMatrix(true, true)
  const box = new THREE.Box3().setFromObject(scales)
  const size = box.getSize(new THREE.Vector3())
  const ratio = canvas.height / canvas.width
  const onTop = SCALES_DISPLAY.face === 'atas'

  let w = size.x * SCALES_DISPLAY.width
  if (!onTop) w = Math.min(w, (size.y * 0.6) / ratio) // muat di sisi depan
  const h = w * ratio

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, toneMapped: false })
  )
  const x = box.min.x + size.x * SCALES_DISPLAY.padX + w / 2

  if (onTop) {
    const z = box.max.z - size.z * SCALES_DISPLAY.padZ - h / 2
    const ray = new THREE.Raycaster(new THREE.Vector3(x, box.max.y + 1, z), DOWN)
    const hit = ray.intersectObject(scales, true)[0]
    mesh.rotation.x = -Math.PI / 2
    mesh.position.set(x, (hit ? hit.point.y : box.max.y) + size.y * 0.02, z)
  } else {
    mesh.position.set(x, box.min.y + size.y / 2, box.max.z + size.z * 0.003)
  }

  mesh.raycast = () => {} // klik tembus ke timbangan
  mesh.visible = false
  mesh.userData.setText = setText // untuk mengubah angka nanti
  return mesh
}

function PourStream() {
  const { scene } = useGLTF(COFFEE_URL)
  const invalidate = useThree((s) => s.invalidate)
  const time = useRef(0)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const mesh = useMemo(() => {
    const model = getBeanModel(scene)
    const m = new THREE.InstancedMesh(model.geometry, model.materials, POUR.stream)
    const white = new THREE.Color(1, 1, 1)
    for (let i = 0; i < POUR.stream; i++) m.setColorAt(i, white)
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    m.raycast = NO_RAYCAST
    m.frustumCulled = false
    m.visible = false
    return m
  }, [scene])

  useFrame((_, delta) => {
    mesh.visible = POUR_STATE.ready
    if (!POUR_STATE.ready) return
    const d = Math.min(delta, 0.05)
    time.current += d
      if (POUR_STATE.target === 'hopper') {
        GRIND.loss = null // biji baru masuk, undian diulang

        const move = Math.min(HOPPER.gramsPerSec * d, POUR_STATE.grams)
        POUR_STATE.grams -= move
        HOPPER.grams += move
        if (POUR_STATE.grams <= 0) stopPour() // mug habis, kembali ke tangan
      } else {
        POUR_STATE.grams = Math.min(
          BEAN_TOTALS[BEAN_TOTALS.length - 1],
          POUR_STATE.grams + d * POUR.gramsPerSec
        )
      }

    const { start: from, to, beanSize } = POUR_STATE
    for (let i = 0; i < POUR.stream; i++) {
      const t = (time.current * POUR.fallSpeed + i / POUR.stream) % 1
            if (t < POUR.forwardAt) {
        // tahap 1: maju keluar dari mulut toples
        dummy.position.lerpVectors(POUR_STATE.start, POUR_STATE.out, t / POUR.forwardAt)
      } else {
        // tahap 2: jatuh ke mug
        const v = (t - POUR.forwardAt) / (1 - POUR.forwardAt)
        dummy.position.lerpVectors(POUR_STATE.out, to, Math.min(1, v * 1.5))
        dummy.position.y = POUR_STATE.out.y + (to.y - POUR_STATE.out.y) * v * v // makin cepat saat jatuh
      }
      dummy.position.x += Math.sin(i * 12.9) * beanSize * 0.3
      dummy.position.z += Math.cos(i * 7.3) * beanSize * 0.3
      dummy.rotation.set(t * 6 + i, i * 2, t * 4)
      dummy.scale.setScalar(beanSize)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
    invalidate()
  })

  return <primitive object={mesh} />
}

function buildMugBeans(mug, model, cfg = MUG_BEANS) {
  mug.updateWorldMatrix(true, true)
  const box = new THREE.Box3().setFromObject(mug)
  const size = box.getSize(new THREE.Vector3())
  const c = box.getCenter(new THREE.Vector3())
  const R = (Math.min(size.x, size.z) / 2) * (1 - cfg.wall)
  const bean = 2 * R * cfg.size
  const rand = seededRandom(3)

  // susun dari bawah ke atas, urutan dalam satu lapis diacak
  const items = []
  const r = R - bean * 0.5
  for (let y = box.min.y + size.y * cfg.floor; items.length < cfg.max; y += bean * 0.55) {
    const layer = []
    for (let x = -r; x <= r; x += bean * 0.8) {
      for (let z = -r; z <= r; z += bean * 0.8) {
        if (Math.hypot(x, z) <= r) layer.push({ p: [c.x + x, y, c.z + z], order: rand() })
      }
    }
    if (!layer.length) break
    items.push(...layer.sort((a, b) => a.order - b.order))
  }

  const mesh = new THREE.InstancedMesh(model.geometry, model.materials, cfg.max)
  const dummy = new THREE.Object3D()
  const color = new THREE.Color()
  items.slice(0, cfg.max).forEach(({ p }, i) => {
    dummy.position.set(...p)
    dummy.rotation.set(rand() * 6, rand() * 6, rand() * 6)
    dummy.scale.setScalar(bean)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
    mesh.setColorAt(i, color.setScalar(0.85 + rand() * 0.15))
  })
  mesh.computeBoundingBox()
  mesh.computeBoundingSphere()
  mesh.raycast = NO_RAYCAST
  mesh.count = 0
  return mesh
}

function HopperBeans() {
  const funnel = useGLTF(MACHINE2_FUNNEL_URL).scene
  const coffee = useGLTF(COFFEE_URL).scene
  const mesh = useMemo(
    () => buildMugBeans(funnel, getBeanModel(coffee), HOPPER_BEANS),
    [funnel, coffee]
  )

  useEffect(() => {
    HOPPER.funnel = funnel
  }, [funnel])

  useFrame(() => {
    mesh.count = beanCount(HOPPER.grams)
  })

  return <primitive object={mesh} />
}

function BeanPicker() {
  const { scene } = useGLTF(COFFEE_URL)
  const camera = useThree((s) => s.camera)
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const pointer = useMemo(() => new THREE.Vector2(), [])
  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const mesh = useMemo(() => {
    const model = getBeanModel(scene)
    const m = new THREE.Mesh(model.geometry, model.materials)
    m.rotation.set(0.6, 0.4, 0.3)
    m.raycast = NO_RAYCAST
    m.visible = false
    return m
  }, [scene])

  useEffect(() => {
    const el = gl.domElement
    let down = null

    const setPointer = (e) => {
      const r = el.getBoundingClientRect()
      pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    }
    const hits = (id) => raycaster.intersectObject(ITEMS.get(id).group(), true).length > 0

    const onDown = (e) => {
      down = { x: e.clientX, y: e.clientY }
    }
    const onMove = (e) => {
      if (!uiState.bean) return
      setPointer(e)
      invalidate()
    }
    const onClick = (e) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > PICK.tapMove) return
      if (uiState.held || uiState.busy || uiState.menu) return
      setPointer(e)
      raycaster.setFromCamera(pointer, camera)

      if (uiState.bean) {
        // buang ke toples yang terbuka
        const intoJar = [...ITEMS.keys()].some((id) => ITEMS.get(id).isOpen() && hits(id))
        if (!intoJar) return
      } else {
        // ambil 1 biji dari mug, hanya saat mode lihat
        if (!uiState.focus || uiState.focus.isMachine || PLACED.get(POUR.host) !== POUR.guest) return
        if (POUR_STATE.grams <= 0 || !ITEMS.has(POUR.guest) || !hits(POUR.guest)) return
        takeBean()
      }
      lastBeanAt = performance.now()
      setUI({ bean: !uiState.bean })
    }

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('click', onClick)
    window.addEventListener('pointermove', onMove)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('click', onClick)
      window.removeEventListener('pointermove', onMove)
    }
  }, [gl, camera, invalidate, pointer, raycaster])

  useFrame(() => {
    mesh.visible = uiState.bean
    if (!uiState.bean) return
    const dist = camera.near * 8 // dekat kamera, supaya tidak tertutup benda lain
    raycaster.setFromCamera(pointer, camera)
    raycaster.ray.at(dist, mesh.position)
    mesh.scale.setScalar(dist * HELD_BEAN_SIZE)
  })

  return <primitive object={mesh} />
}

function Scales(props) {
  const { scene } = useGLTF(SCALES_URL)
  const display = useMemo(() => buildScalesDisplay(scene), [scene])
  const scenes = useMemo(() => [scene, display], [scene, display])

  useFrame(() => {
    display.visible = PLACED.has('scales')
    const text = POUR_STATE.grams.toFixed(1).padStart(4, '0')
    if (display.userData.text !== text) {
      display.userData.text = text
      display.userData.setText(text)
    }
  })

  useEffect(
    () => () => {
      display.geometry.dispose()
      display.material.map.dispose()
      display.material.dispose()
    },
    [display]
  )

  return <PickableCore scenes={scenes} {...props} />
}

function Distribution(props) {
  return <Pickable url={DISTRIBUTION_URL} {...props} />
}

function Filter(props) {
  return <Pickable url={FILTER_URL} dots {...props} />
}

function Weiss(props) {
  return <Pickable url={WEISS_URL} {...props} />
}

function buildMilkLiquid(cup) {
  cup.updateWorldMatrix(true, true)
  const box = new THREE.Box3().setFromObject(cup)
  const size = box.getSize(new THREE.Vector3())

  // tengah dan lebar diambil dari dasar cup, supaya gagang dan corot tidak terhitung
  const base = new THREE.Box3()
  const v = new THREE.Vector3()
  const spout = new THREE.Vector3(-Infinity, 0, 0)
  cup.traverse((o) => {
    if (!o.isMesh) return
    const pos = o.geometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld)
      if (v.x > spout.x) spout.copy(v) // titik paling kanan = ujung lancip
      if (v.y < box.min.y + size.y * 0.1) base.expandByPoint(v)
    }
  })
  const c = base.getCenter(new THREE.Vector3())
  const baseSize = base.getSize(new THREE.Vector3())
  const r = Math.min(baseSize.x, baseSize.z) * MILK_FILL.radius

  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 1, 32),
    new THREE.MeshStandardMaterial({ color: MILK_FILL.color, roughness: 0.35 })
  )
  mesh.scale.set(r, 0.001, r)
  mesh.userData.radius = r
  mesh.userData.spout = spout
  mesh.userData.floor = box.min.y + size.y * MILK_FILL.floor
  mesh.userData.depth = size.y * (MILK_FILL.max - MILK_FILL.floor)
  mesh.userData.rim = new THREE.Vector3(c.x, box.max.y, c.z)
  mesh.position.set(c.x, mesh.userData.floor, c.z)
  mesh.raycast = NO_RAYCAST
  mesh.visible = false
  return mesh
}

function MilkCup(props) {
  const { scene } = useGLTF(MILKCUP_URL)
  const liquid = useMemo(() => buildMilkLiquid(scene), [scene])
  const scenes = useMemo(() => [scene, liquid], [scene, liquid])

  useEffect(() => {
    MILK_REF.liquid = liquid
  }, [liquid])

  useFrame(() => {
    const h = liquid.userData.depth * MILK_CUP.level
    liquid.visible = MILK_CUP.level > 0
    liquid.scale.y = Math.max(h, 0.001)
    liquid.position.y = liquid.userData.floor + h / 2
  })

  return <PickableCore scenes={scenes} {...props} />
}

function Mug2(props) {
  const { scene } = useGLTF(MUG2_URL)
  const coffee = useGLTF(COFFEE_URL).scene
  const beans = useMemo(() => buildMugBeans(scene, getBeanModel(coffee)), [scene, coffee])
  const scenes = useMemo(() => [scene, beans], [scene, beans])

  useFrame(() => {
    beans.count = beanCount(POUR_STATE.grams)
  })

  return <PickableCore scenes={scenes} {...props} />
}

const CLUMP = {
  dots: 70,              // jumlah bintik hitam
  dotSize: [2, 6],       // ukuran bintik (kecil, besar)
  dotColor: '#150b04',
  lumps: 90,             // jumlah gumpalan terang
  lumpSize: [6, 14],
  lumpColor: '#5c3820',
}

function createPowderTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const ctx = canvas.getContext('2d')
  const rand = seededRandom(11)

  ctx.fillStyle = GRIND.color
  ctx.fillRect(0, 0, 256, 256)

  const scatter = (count, [min, max], color) => {
    ctx.fillStyle = color
    for (let i = 0; i < count; i++) {
      ctx.beginPath()
      ctx.arc(rand() * 256, rand() * 256, min + rand() * (max - min), 0, Math.PI * 2)
      ctx.fill()
    }
  }
  scatter(CLUMP.lumps, CLUMP.lumpSize, CLUMP.lumpColor)
  scatter(CLUMP.dots, CLUMP.dotSize, CLUMP.dotColor)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

const SMOOTH_BUMP = {
  count: 7,      // jumlah gundukan
  amp: 0.3,      // tinggi gundukan, x tebal bubuk (naikkan kalau kurang terlihat dari samping)
  sizeMin: 0.1,  // lebar gundukan terkecil, x radius bubuk
  sizeMax: 0.22, // lebar gundukan terbesar
  noise: 0.04,   // riak halus di seluruh permukaan, x tebal bubuk (0 = mulus)
}

function buildSmoothLayer(material) {
  const rand = seededRandom(21)
  const blobs = Array.from({ length: SMOOTH_BUMP.count }, () => {
    const a = rand() * Math.PI * 2
    const r = Math.sqrt(rand()) * 0.8
    return {
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
      s: THREE.MathUtils.lerp(SMOOTH_BUMP.sizeMin, SMOOTH_BUMP.sizeMax, rand()),
      h: 0.4 + 0.6 * rand(),
    }
  })

  // sisi samping (tanpa tutup atas)
  const side = new THREE.Mesh(new THREE.CylinderGeometry(1.002, 1.002, 1.01, 48, 1, true), material)

  // permukaan atas: cakram berlingkar-lingkar supaya bisa dibuat bergelombang
  const topGeo = new THREE.RingGeometry(0, 1, 48, 14)
  topGeo.rotateX(-Math.PI / 2)
  const pos = topGeo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    let y = 0
    blobs.forEach((b) => {
      const d2 = (x - b.x) ** 2 + (z - b.z) ** 2
      y += b.h * Math.exp(-d2 / (2 * b.s * b.s))
    })
    y = y * SMOOTH_BUMP.amp + Math.sin(x * 9 + 1.3) * Math.sin(z * 8 + 0.7) * SMOOTH_BUMP.noise
    const edge = Math.hypot(x, z)
    y *= 1 - THREE.MathUtils.smoothstep(edge, 0.85, 1) // tepi tetap rata
    pos.setY(i, Math.max(0, y))
  }
  topGeo.computeVertexNormals()
  const top = new THREE.Mesh(topGeo, material)
  top.position.y = 0.505

  const group = new THREE.Group()
  group.userData.top = top   // TAMBAH di sini
  group.add(side, top)
  group.traverse((o) => {
    o.raycast = NO_RAYCAST
  })
  return group
}

function buildPortaPowder(porta) {
  porta.updateWorldMatrix(true, true)
  const box = new THREE.Box3().setFromObject(porta)
  const size = box.getSize(new THREE.Vector3())
  const c = box.getCenter(new THREE.Vector3())
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 1, 32),
    new THREE.MeshStandardMaterial({ map: createPowderTexture(), roughness: 1 })
  )
  const r = size.x * PORTA_POWDER.radius
  mesh.scale.set(r, 0.001, r)
  mesh.userData.floor = box.min.y + size.y * PORTA_POWDER.floor
  mesh.userData.depth = size.y * PORTA_POWDER.depth
  mesh.userData.width = size.x
  mesh.userData.bottom = box.min.y
  mesh.position.set(c.x, mesh.userData.floor, box.min.z + size.x * PORTA_POWDER.back)
  mesh.raycast = NO_RAYCAST
  mesh.visible = false
  // lapisan cokelat polos berpermukaan tidak rata, makin tampak saat diaduk
  const smoothMat = new THREE.MeshStandardMaterial({
    color: GRIND.color,
    roughness: 1,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  })
  const smooth = buildSmoothLayer(smoothMat)
  mesh.add(smooth)
  mesh.userData.top = smooth.userData.top
  mesh.userData.smoothMat = smoothMat
  return mesh
}

function Model(props) {
  const { scene } = useGLTF(MODEL_URL)
  useFilterDots(scene, PORTA_OPTS)
  const powder = useMemo(() => buildPortaPowder(scene), [scene])
  const scenes = useMemo(() => [scene, powder], [scene, powder])

    useEffect(() => {
    STIR_REF.powder = powder
    return () => {
      STIR_REF.powder = null
    }
  }, [powder])

  useFrame(() => {
    const h =
      powder.userData.depth *
      Math.min(1, PORTA.grams / PORTA_POWDER.full) *
      (1 - TAMP.compress * PORTA.packed)
    powder.visible = PORTA.grams > 0
    powder.scale.y = Math.max(h, 0.001)
    powder.position.y = powder.userData.floor + h / 2
    powder.userData.smoothMat.opacity = PORTA.smooth   // KEMBALIKAN
    powder.userData.top.scale.y = Math.max(0.001, 1 - PORTA.level)
  })

  return <PickableCore scenes={scenes} {...props} />
}

function GrindFx() {
  const invalidate = useThree((s) => s.invalidate)
  const time = useRef(0)
  const tmp = useMemo(
    () => ({
      dummy: new THREE.Object3D(),
      box: new THREE.Box3(),
      size: new THREE.Vector3(),
      c: new THREE.Vector3(),
    }),
    []
  )
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.TetrahedronGeometry(0.5),
      new THREE.MeshStandardMaterial({ color: GRIND.color, roughness: 1 }),
      GRIND.count
    )
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    m.raycast = NO_RAYCAST
    m.frustumCulled = false
    m.visible = false
    return m
  }, [])

  useFrame((_, delta) => {
    mesh.visible = GRIND.on && !!GRIND.body
    if (!mesh.visible) return
    const d = Math.min(delta, 0.05)
    time.current += d

    const hasPorta = DOCKS.porta.at === 'machine2'
    const move = Math.min(GRIND.gramsPerSec * d, HOPPER.grams)

    // tutup terbuka: sebagian bubuk bisa tercecer
    let lost = 0
    if (hasPorta && LID2.open) {
      if (!GRIND.loss) GRIND.loss = rollLoss(HOPPER.grams)
      lost = Math.min(move * GRIND.loss.ratio, GRIND.loss.left)
      GRIND.loss.left -= lost
    }

    HOPPER.grams -= move
    const added = move - lost
    if (hasPorta && added > 0) {
      const total = PORTA.grams + added
      PORTA.smooth = total > 0 ? (PORTA.smooth * PORTA.grams) / total : 0 // bubuk baru masih bergumpal
      PORTA.grams = total
      PORTA.level = 0
      PORTA.packed = 0
    }

    if (HOPPER.grams <= 0) {
      GRIND.on = false
      GRIND.loss = null // isi corong habis, undian berikutnya baru
      mesh.visible = false
      refresh()
      return
    }

    // serbuk jatuh
    const { dummy, box, size, c } = tmp
    box.setFromObject(GRIND.body)
    box.getSize(size)
    box.getCenter(c)
    const x = c.x + size.x * GRIND.x
    const z = c.z + size.z * GRIND.forward
    const y0 = box.min.y + size.y * GRIND.top
    const y1 = box.min.y + size.y * (hasPorta ? GRIND.bottomPorta : GRIND.bottom)
    const spread = size.x * GRIND.spread

    for (let i = 0; i < GRIND.count; i++) {
      const t = (time.current * GRIND.speed + i / GRIND.count) % 1
      const wide = spread * (0.3 + 0.7 * t)
      dummy.position.set(
        x + Math.sin(i * 12.9) * wide,
        y0 + (y1 - y0) * t * t,
        z + Math.cos(i * 7.3) * wide
      )
      dummy.rotation.set(i, t * 8, i * 2)
      dummy.scale.setScalar(size.x * GRIND.grain)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
    invalidate()
  })

  return <primitive object={mesh} />
}

function BrewFx() {
  const invalidate = useThree((s) => s.invalidate)
  const time = useRef(0)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const tip = useMemo(() => new THREE.Vector3(), [])
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 8, 6),
      new THREE.MeshStandardMaterial({ roughness: 0.15, transparent: true }),
      BREW.count
    )
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    m.raycast = NO_RAYCAST
    m.frustumCulled = false
    m.visible = false
    return m
  }, [])

  useFrame((_, delta) => {
    const p = STIR_REF.powder
    mesh.visible = BREW.on && !!p
    if (!mesh.visible) return
    const d = Math.min(delta, 0.05)
    time.current += d
    BREW.t += d

    const hasPorta = DOCKS.porta.at === 'machine1'
    const hasCup = DOCKS.mug1.at === 'machine1' && !!BREW_REF.cup
    const isCoffee = hasPorta && PORTA.grams > 0

    mesh.material.color.set(isCoffee ? BREW.coffeeColor : BREW.waterColor)
    mesh.material.opacity = isCoffee ? 0.95 : 0.55

    if (hasCup) {
      const cap = (CUP_FILL.max - CUP_FILL.floor) / (CUP_FILL.latte - CUP_FILL.floor)
      const add = Math.max(0, Math.min((d / BREW.duration) * cap, cap - CUP.level))
      CUP.level += add
      if (isCoffee) CUP.coffee += add
    }

    const W = p.userData.width
    const x = p.position.x + W * BREW.headX
    const z = p.position.z + W * BREW.headZ
    const y0 = hasPorta
      ? p.userData.bottom + W * BREW.spoutY
      : p.userData.floor + W * BREW.headY
    const y1 = hasCup
      ? BREW_REF.cup.localToWorld(tip.set(0, 0.5, 0)).y // permukaan cairan di mug
      : p.userData.bottom - W * BREW.end
    const size = W * BREW.drop

    mesh.count = hasPorta ? BREW.count : BREW.dripCount
    for (let i = 0; i < mesh.count; i++) {
      const t = (time.current * BREW.speed + i / mesh.count) % 1
      const side = hasPorta ? (i % 2 ? 1 : -1) : 0 // dua corong
      const open = Math.min(1, t / BREW.splitAt)
      dummy.position.set(
        x + side * W * BREW.spread * open + Math.sin(i * 12.9) * size * 0.4,
        y0 + (y1 - y0) * t * (0.4 + 0.6 * t),
        z + Math.cos(i * 7.3) * size * 0.4
      )
      dummy.scale.set(size, size * (hasPorta ? 3 : 1.6), size)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true

    if (BREW.t >= BREW.duration) {
      BREW.on = false
      mesh.visible = false
      refresh()
      return
    }
    invalidate()
  })

  return <primitive object={mesh} />
}

function MilkFx() {
  const invalidate = useThree((s) => s.invalidate)
  const time = useRef(0)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const to = useMemo(() => new THREE.Vector3(), [])
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 8, 6),
      new THREE.MeshStandardMaterial({ color: MILK_FILL.color, roughness: 0.35 }),
      MILK_POUR.count
    )
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    m.raycast = NO_RAYCAST
    m.frustumCulled = false
    m.visible = false
    return m
  }, [])

    useFrame((_, delta) => {
    const L = LATTE.on ? BREW_REF.cup : MILK_REF.liquid // tujuan aliran
    mesh.visible = (MILK_POUR.on || LATTE.on) && !!L
    if (!mesh.visible) return
    time.current += Math.min(delta, 0.05)
    if (LATTE.on) to.copy(LATTE.to)
    else L.localToWorld(to.set(0, 0.5, 0))
    const from = LATTE.on ? LATTE.from : MILK_POUR.from
    const size = MILK_REF.liquid.userData.radius * MILK_POUR.drop

    for (let i = 0; i < MILK_POUR.count; i++) {
      const t = (time.current * MILK_POUR.speed + i / MILK_POUR.count) % 1
      dummy.position.lerpVectors(from, to, t)
      dummy.position.y = from.y + (to.y - from.y) * t * t
      dummy.scale.set(size, size * 2.5, size)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
    invalidate()
  })

  return <primitive object={mesh} />
}

function createSteamTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

function SteamFx() {
  const invalidate = useThree((s) => s.invalidate)
  const time = useRef(0)
  const from = useMemo(() => new THREE.Vector3(), [])
  const [wand, cup] = useMemo(() => {
    const map = createSteamTexture()
    const make = () => {
      const group = new THREE.Group()
      for (let i = 0; i < STEAM.puffs; i++) {
        const sprite = new THREE.Sprite(
          new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false })
        )
        sprite.raycast = NO_RAYCAST
        group.add(sprite)
      }
      group.visible = false
      return group
    }
    return [make(), make()]
  }, [])

  // dir: -1 = uap turun dari pipa, 1 = uap naik dari susu
  const animate = (group, origin, r, dir) => {
    group.children.forEach((sprite, i) => {
      const t = (time.current * STEAM.speed + i / STEAM.puffs) % 1
      const spread = r * 0.5 * t
      sprite.position.set(
        origin.x + Math.sin(i * 12.9) * spread,
        origin.y + dir * r * STEAM.length * t,
        origin.z + Math.cos(i * 7.3) * spread
      )
      sprite.scale.setScalar(r * STEAM.size * (0.4 + t))
      sprite.material.opacity = STEAM.opacity * Math.sin(t * Math.PI)
    })
  }

  useFrame((_, delta) => {
    const L = MILK_REF.liquid
    wand.visible = STEAM.on && !STEAM.holding && !!PIPE_REF.tip && !!L
    cup.visible = STEAM.heat >= STEAM.duration && MILK_CUP.level > 0 && !!L
    if (!wand.visible && !cup.visible) return
    time.current += Math.min(delta, 0.05)

    const r = L.userData.radius
    if (wand.visible) animate(wand, PIPE_REF.tip, r, -1)
    if (cup.visible) animate(cup, L.localToWorld(from.set(0, 0.5, 0)), r, 1)
    invalidate()
  })

  return (
    <>
      <primitive object={wand} />
      <primitive object={cup} />
    </>
  )
}

function JarPickable(props) {
  const jar = useGLTF(JAR_URL).scene
  const lid = useGLTF(LID_URL).scene
  const vacum = useGLTF(VACUM_URL).scene
  const button = useGLTF(JAR_BUTTON_URL).scene

  useGlass(jar)
  useWood(vacum)
  useWood(button)

  const beans = useCoffeeBeans(jar, 1)
  const scenes = useMemo(() => [jar, lid, vacum, button, beans], [jar, lid, vacum, button, beans])
  const lidScenes = useMemo(() => [lid, vacum, button], [lid, vacum, button])
  return (
    <PickableCore
      canPour
      scenes={scenes}
      lidScenes={lidScenes}
      vacumScene={vacum}
      buttonScene={button}
      {...props}
    />
  )
}

function useClonedScene(url) {
  const { scene } = useGLTF(url)
  return useMemo(() => scene.clone(true), [scene])
}

function JarSet(props) {
  const jar = useClonedScene(JAR_URL)
  const lid = useClonedScene(LID_URL)
  const vacum = useClonedScene(VACUM_URL)
  const button = useClonedScene(JAR_BUTTON_URL)

  useGlass(jar)
  useWood(vacum)
  useWood(button)

  // geser set toples dengan menggeser akar scene-nya, BUKAN grup pembungkus
  const parts = useMemo(() => {
    const list = [jar, lid, vacum, button]

    // jarak geser = lebar toples x JAR2_GAP (tidak bergantung satuan scene)
    const box = new THREE.Box3().setFromObject(jar)
    const offset = new THREE.Vector3(
      -(box.max.x - box.min.x) * JAR2_GAP,
      JAR2_Y,
      JAR2_Z
    )

    list.forEach((s) => {
      if (!s.userData.base) s.userData.base = s.position.clone() // posisi asli, disimpan sekali
      s.position.copy(s.userData.base).add(offset) // aman walau dijalankan dua kali (StrictMode)
    })
    return list
  }, [jar, lid, vacum, button])

  // harus setelah parts, supaya biji dihitung dari toples yang sudah digeser
  const beans = useCoffeeBeans(parts[0], 7)
  const scenes = useMemo(() => [...parts, beans], [parts, beans])
  const lidScenes = useMemo(() => [lid, vacum, button], [lid, vacum, button])

  return (
    <PickableCore
      canPour
      scenes={scenes}
      lidScenes={lidScenes}
      vacumScene={vacum}
      buttonScene={button}
      {...props}
    />
  )
}

function TampPickable(props) {
  const tamp1 = useGLTF(TAMP1_URL).scene
  const tamp2 = useGLTF(TAMP2_URL).scene

  const scenes = useMemo(() => [tamp1, tamp2], [tamp1, tamp2])
  return <PickableCore scenes={scenes} {...props} />
}

function Milk(props) {
  const milk = useGLTF(MILK_URL).scene
  const milklid1 = useGLTF(LID1_MILK_URL).scene
  const milklid2 = useGLTF(LID2_MILK_URL).scene

  const scenes = useMemo(() => [milk, milklid1, milklid2], [milk, milklid1, milklid2])
  const lidScenes = useMemo(() => [milklid2], [milklid2])
  return (
    <PickableCore
      scenes={scenes}
      lidScenes={lidScenes}
      buttonScene={milklid2}
      animCfg={MILK_ANIM}
      {...props}
    />
  )
}

function Background() {
  const { scene } = useGLTF(BG_URL)
  return <primitive object={scene} />
}

function Table() {
  const { scene } = useGLTF(TABLE_URL)
  const woodMaterial = useMemo(() => createWoodMaterial(WOOD), [])
  const invalidate = useThree((s) => s.invalidate)

  useEffect(() => {
    scene.updateWorldMatrix(true, true)

    const meshes = []
    scene.traverse((obj) => {
      if (obj.isMesh) meshes.push(obj)
    })

    const sizeOf = (m) => new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3())

    let targets = []
    let cara = ''

    if (WOOD_MESH_NAME) {
      targets = meshes.filter((m) => m.name === WOOD_MESH_NAME)
      cara = 'nama manual'
    }

    if (!targets.length && meshes.length) {
      const info = meshes.map((m) => {
        const s = sizeOf(m)
        return { m, area: s.x * s.z, h: s.y }
      })
      const maxArea = Math.max(...info.map((i) => i.area))
      const candidates = info
        .filter((i) => i.area >= maxArea * 0.5)
        .sort((a, b) => a.h - b.h)
      targets = [candidates[0].m]
      cara = 'paling tipis dan lebar'
    }

    targets.forEach((m) => {
      m.material = woodMaterial
    })
    fitWood(woodMaterial, targets, WOOD)

    if (targets[0]) TABLE_BOX.setFromObject(targets[0])

    TABLE_FULL.setFromObject(scene)
    meshes.forEach((m) => {
      if (!TABLE_MESHES.includes(m)) TABLE_MESHES.push(m)
    })

    if (DEBUG_TABLE) {
      console.table(
        meshes.map((m) => {
          const s = sizeOf(m)
          return {
            mesh: m.name,
            material: m.material?.name,
            lebarX: +s.x.toFixed(2),
            tinggiY: +s.y.toFixed(2),
            dalamZ: +s.z.toFixed(2),
            kena: targets.includes(m),
          }
        })
      )
      console.log(
        `[Table] kayu dipasang ke: ${targets.map((t) => t.name).join(', ')} (cara: ${cara})`
      )
    }
    invalidate()
  }, [scene, woodMaterial, invalidate])

  useEffect(() => {
    return () => {
      woodMaterial.dispose()
    }
  }, [woodMaterial])

  return <primitive object={scene} />
}

function MiniTable() {
  const { scene } = useGLTF(MINITABLE_URL)
  const woodMaterial = useMemo(() => createWoodMaterial(WOOD_MINI), [])
  const invalidate = useThree((s) => s.invalidate)

  useEffect(() => {
    scene.updateWorldMatrix(true, true)

    const meshes = []
    scene.traverse((obj) => {
      if (obj.isMesh) meshes.push(obj)
    })

    meshes.forEach((m) => {
      m.material = woodMaterial
    })
    fitWood(woodMaterial, meshes, WOOD_MINI)

    meshes.forEach((m) => {
      if (!TABLE_MESHES.includes(m)) TABLE_MESHES.push(m)
    })
    invalidate()
  }, [scene, woodMaterial, invalidate])

  useEffect(() => {
    return () => {
      woodMaterial.dispose()
    }
  }, [woodMaterial])

  return <primitive object={scene} />
}

function Machine() {
  const { scene } = useGLTF(MACHINE_URL)
  useObstacle('machine1', [scene])
  return <primitive object={scene} />
}

function MachinePipe() {
  const { scene } = useGLTF(MACHINE_PIPE_URL)
  useObstacle('machine1', [scene]) // pipa uap ikut menghalangi

  useEffect(() => {
    scene.updateWorldMatrix(true, true)
    const box = new THREE.Box3().setFromObject(scene)
    const size = box.getSize(new THREE.Vector3())
    const low = new THREE.Box3()  // ujung pipa
    const mid = new THREE.Box3()  // irisan pipa sedikit di atas ujung
    const midY = box.min.y + size.y * 0.2
    const tri = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
    const hit = new THREE.Vector3()

    scene.traverse((o) => {
      if (!o.isMesh) return
      const pos = o.geometry.attributes.position
      const index = o.geometry.index
      const total = index ? index.count : pos.count
      for (let i = 0; i < total; i += 3) {
        tri.forEach((v, k) => {
          v.fromBufferAttribute(pos, index ? index.getX(i + k) : i + k).applyMatrix4(o.matrixWorld)
          if (v.y < box.min.y + size.y * 0.03) low.expandByPoint(v)
        })
        for (let k = 0; k < 3; k++) {
          const a = tri[k]
          const b = tri[(k + 1) % 3]
          if ((a.y - midY) * (b.y - midY) < 0) {
            mid.expandByPoint(hit.lerpVectors(a, b, (midY - a.y) / (b.y - a.y)))
          }
        }
      }
    })

    PIPE_REF.tip = low.getCenter(new THREE.Vector3())
    PIPE_REF.dir = mid.getCenter(new THREE.Vector3()).sub(PIPE_REF.tip).normalize() // arah pipa ke atas
    PIPE_REF.box = box.expandByScalar(size.x * 0.3) // area klik sedikit dilonggarkan
  }, [scene])

  return <primitive object={scene} />
}

function MachineButton1() {
  const { scene } = useGLTF(MACHINE_BUTTON1_URL)
  return <primitive object={scene} />
}

function MachineButton2() {
  const { scene } = useGLTF(MACHINE_BUTTON2_URL)
  return <primitive object={scene} />
}

function MachineButton3() {
  const { scene } = useGLTF(MACHINE_BUTTON3_URL)
  return <primitive object={scene} />
}

function Machine2() {
  const { scene } = useGLTF(MACHINE2_URL)
  useObstacle('machine2', [scene])
  useEffect(() => {
    GRIND.body = scene
  }, [scene])
  return <primitive object={scene} />
}

function Machine2Funnel() {
  const { scene } = useGLTF(MACHINE2_FUNNEL_URL)
  useGlass(scene)
  return <primitive object={scene} />
}

function Machine2Funnel2() {
  const { scene } = useGLTF(MACHINE2_FUNNEL2_URL)
  return <primitive object={scene} />
}

function Machine2Lid({ resetKey }) {
  const { scene } = useGLTF(MACHINE2_LID_URL)
  const invalidate = useThree((s) => s.invalidate)
  const angle = useRef(0)
  const q = useMemo(() => new THREE.Quaternion(), [])

  // posisi tertutup dan titik engsel, disimpan sekali saja
  const closed = useMemo(() => {
    if (!scene.userData.closed) {
      scene.updateWorldMatrix(true, true)
      const box = new THREE.Box3().setFromObject(scene)
      scene.userData.closed = {
        pos: scene.position.clone(),
        quat: scene.quaternion.clone(),
        pivot: new THREE.Vector3(box.min.x, box.min.y, (box.min.z + box.max.z) / 2),
      }
    }
    return scene.userData.closed
  }, [scene])

  useEffect(() => {
    LID2.open = false
    invalidate()
  }, [resetKey, invalidate])

  useFrame((_, delta) => {
    const goal = LID2.open ? THREE.MathUtils.degToRad(LID2_HINGE.angle) : 0
    if (angle.current === goal) return
    angle.current = THREE.MathUtils.damp(angle.current, goal, LID2_HINGE.damp, Math.min(delta, 0.05))
    if (Math.abs(angle.current - goal) < 0.001) angle.current = goal

    // putar mengelilingi engsel di tepi kiri
    q.setFromAxisAngle(TILT_AXIS, angle.current)
    scene.position.copy(closed.pos).sub(closed.pivot).applyQuaternion(q).add(closed.pivot)
    scene.quaternion.copy(q).multiply(closed.quat)
    invalidate()
  })

  return <primitive object={scene} />
}

function Machine2Button1() {
  const { scene } = useGLTF(MACHINE2_BUTTON1_URL)
  return <primitive object={scene} />
}

function Machine2Button2() {
  const { scene } = useGLTF(MACHINE2_BUTTON2_URL)
  return <primitive object={scene} />
}

function Machine2Button3() {
  const { scene } = useGLTF(MACHINE2_BUTTON3_URL)
  return <primitive object={scene} />
}

function CameraRig({ targetRef, mode }) {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)

  const poses = useRef(null)
  const progress = useRef(0) // 0 = mode diam, 1 = mode gerak
  const anim = useRef(null) // tween yang sedang berjalan
  const duration = useRef(CAM.desktop.duration)
  const modeRef = useRef(mode)

  const inputN = useRef(0)
  const lastN = useRef(0)
  const yawReady = useRef(false)
  const yaw = useRef(0)
  const maxYaw = useRef(THREE.MathUtils.degToRad(CAM.desktop.maxYaw))

  const tmpTarget = useMemo(() => new THREE.Vector3(), [])

  const tmpPos = useMemo(() => new THREE.Vector3(), [])
  const focusAt = useRef(new THREE.Vector3())
  const focusK = useRef(0)

  const focusCfg = useRef({ dist: FOCUS.dist, rise: FOCUS.rise })

  const applyPose = () => {
    const p = poses.current
    if (!p) return
    const e = progress.current
    const f = focusK.current
    camera.position.lerpVectors(p.idle.pos, p.play.pos, e)
    BASE_CAM.copy(camera.position)
    tmpTarget.lerpVectors(p.idle.target, p.play.target, e)
    if (f > 0) {
      tmpPos.copy(camera.position).sub(focusAt.current).multiplyScalar(focusCfg.current.dist).add(focusAt.current)
      tmpPos.y += camera.position.distanceTo(focusAt.current) * focusCfg.current.rise
      camera.position.lerp(tmpPos, f)
      tmpTarget.lerp(focusAt.current, f)
    }
    camera.lookAt(tmpTarget)

    const angle = yaw.current * maxYaw.current * e * (1 - f)
    if (Number.isFinite(angle) && angle !== 0) camera.rotateOnWorldAxis(UP, -angle)
  }

  useEffect(() => {
    const group = targetRef.current
    if (!group) return

    group.updateWorldMatrix(true, true)
    const box = new THREE.Box3().setFromObject(group)
    if (box.isEmpty()) return

    const center = box.getCenter(new THREE.Vector3())
    const s = box.getSize(new THREE.Vector3())

    const fov = THREE.MathUtils.degToRad(camera.fov)
    const aspect = size.width / size.height
    const cfg = aspect < 1 ? CAM.mobile : CAM.desktop
    duration.current = cfg.duration ?? 1.4
    maxYaw.current = THREE.MathUtils.degToRad(cfg.maxYaw ?? 6)

    const alongZ = Math.abs(FRONT.z) > 0.5
    const width = alongZ ? s.x : s.z
    const depth = alongZ ? s.z : s.x

    const distForHeight = s.y / 2 / Math.tan(fov / 2)
    const distForWidth = width / 2 / (Math.tan(fov / 2) * aspect)
    const dist = Math.max(distForHeight, distForWidth) * cfg.fitMargin + depth / 2

    const idleDir = FRONT.clone().normalize()
    const idleTarget = new THREE.Vector3(center.x, center.y + s.y * cfg.lift, center.z)
    const idlePos = idleTarget.clone().addScaledVector(idleDir, dist)

    const playDir = new THREE.Vector3(FRONT.x, FRONT.y + cfg.rise, FRONT.z).normalize()
    const playTarget = new THREE.Vector3(center.x, center.y + s.y * cfg.targetLift, center.z)
    const playPos = playTarget.clone().addScaledVector(playDir, dist * (1 - cfg.forward))

    poses.current = {
      idle: { pos: idlePos, target: idleTarget },
      play: { pos: playPos, target: playTarget },
    }

    camera.near = dist / 100
    camera.far = dist * 1000
    camera.updateProjectionMatrix()

    applyPose()
    invalidate()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera, size, targetRef, invalidate])

  // ganti mode: mulai tween dari posisi kamera saat ini, rotasi aktif setelah jeda
  useEffect(() => {
    modeRef.current = mode
    const to = mode === 'move' ? 1 : 0

    if (progress.current !== to) {
      anim.current = {
        from: progress.current,
        to,
        start: performance.now(),
        ms: duration.current * 1000,
      }
    }
    if (DEBUG_CAM) console.log('[cam] mode ->', mode, 'progress', progress.current.toFixed(2))

    yawReady.current = false
    inputN.current = 0

    let timer
    if (mode === 'move') {
      timer = setTimeout(() => {
        yawReady.current = true
        inputN.current = lastN.current
        invalidate()
      }, YAW_DELAY_MS)
    }

    invalidate()
    return () => clearTimeout(timer)
  }, [mode, invalidate])

  useEffect(() => {
    const el = gl.domElement
    const clampN = (v) => THREE.MathUtils.clamp(v, -1, 1)

    const onMouseMove = (e) => {
      if (e.pointerType !== 'mouse') return
      const n = clampN(((e.clientX / window.innerWidth) * 2 - 1) / MOUSE_FULL_AT)
      lastN.current = n
      if (uiState.inspecting || uiState.focus) return
      if (DEBUG_CAM) console.log('[cam] mouse', modeRef.current, yawReady.current, n.toFixed(2))
      if (modeRef.current !== 'move' || !yawReady.current) return
      inputN.current = n
      invalidate()
    }

    let drag = null
    const onDown = (e) => {
      if (uiState.inspecting || uiState.focus) return
      if (e.pointerType === 'mouse') return
      if (modeRef.current !== 'move' || !yawReady.current) return
      drag = { id: e.pointerId, x: e.clientX, n: inputN.current }
    }
    const onMove = (e) => {
      if (!drag || e.pointerId !== drag.id) return
      const dx = e.clientX - drag.x
      inputN.current = clampN(drag.n + (SWIPE_DIR * dx) / (window.innerWidth * SWIPE_RANGE))
      invalidate()
    }
    const onUp = (e) => {
      if (!drag || e.pointerId !== drag.id) return
      drag = null
      if (SWIPE_RETURN) {
        inputN.current = 0
        invalidate()
      }
    }

    window.addEventListener('pointermove', onMouseMove)
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMouseMove)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
    }
  }, [gl, invalidate])

  useFrame((_, delta) => {
    if (!poses.current) return
    const dt = Math.min(delta, 0.05)
    let moving = false

    // tween perpindahan mode (berbasis waktu, bukan delta)
    const a = anim.current
    if (a) {
      const k = Math.min(1, (performance.now() - a.start) / a.ms)
      progress.current = a.from + (a.to - a.from) * easeInOut(k)
      moving = true
      if (k >= 1) {
        progress.current = a.to
        anim.current = null
        if (DEBUG_CAM) console.log('[cam] selesai', progress.current)
      }
    }

    // rotasi nengok
    const yd = inputN.current - yaw.current
    if (Math.abs(yd) > 0.0005) {
      yaw.current = THREE.MathUtils.damp(yaw.current, inputN.current, YAW_DAMP, dt)
      moving = true
    } else if (yd !== 0) {
      yaw.current = inputN.current
      moving = true
    }

    if (uiState.focus) {
      focusAt.current.copy(uiState.focus)
      focusCfg.current.dist = uiState.focus.dist ?? FOCUS.dist
      focusCfg.current.rise = uiState.focus.rise ?? FOCUS.rise
    }
      const focusGoal = uiState.focus ? 1 : 0
      if (focusK.current !== focusGoal) {
        focusK.current = THREE.MathUtils.damp(focusK.current, focusGoal, FOCUS.damp, dt)
        if (Math.abs(focusK.current - focusGoal) < 0.001) focusK.current = focusGoal
        moving = true
      }

    if (moving) {
      applyPose()
      invalidate()
    }
  })

  return null
}

useGLTF.preload(MODEL_URL)
useGLTF.preload(BG_URL)
useGLTF.preload(TABLE_URL)
useGLTF.preload(MUG_URL)
useGLTF.preload(MUG2_URL)
useGLTF.preload(SCALES_URL)
useGLTF.preload(WEISS_URL)
useGLTF.preload(MILKCUP_URL)
useGLTF.preload(DISTRIBUTION_URL)
useGLTF.preload(MINITABLE_URL)
useGLTF.preload(FILTER_URL)

useGLTF.preload(MILK_URL)
useGLTF.preload(LID1_MILK_URL)
useGLTF.preload(LID2_MILK_URL)

useGLTF.preload(TAMP1_URL)
useGLTF.preload(TAMP2_URL)

useGLTF.preload(JAR_URL)
useGLTF.preload(LID_URL)
useGLTF.preload(VACUM_URL)
useGLTF.preload(JAR_BUTTON_URL)

useGLTF.preload(MACHINE_URL)
useGLTF.preload(MACHINE_PIPE_URL)
useGLTF.preload(MACHINE_BUTTON1_URL)
useGLTF.preload(MACHINE_BUTTON2_URL)
useGLTF.preload(MACHINE_BUTTON3_URL)

useGLTF.preload(MACHINE2_URL)
useGLTF.preload(MACHINE2_FUNNEL_URL)
useGLTF.preload(MACHINE2_FUNNEL2_URL)
useGLTF.preload(MACHINE2_LID_URL)
useGLTF.preload(MACHINE2_BUTTON1_URL)
useGLTF.preload(MACHINE2_BUTTON2_URL)
useGLTF.preload(MACHINE2_BUTTON3_URL)

useGLTF.preload(COFFEE_URL)

function ModeSync({ mode }) {
  const invalidate = useThree((s) => s.invalidate)

  useEffect(() => {
    invalidate()
  }, [mode, invalidate])

  return null
}

export default function Hero() {
  const focusRef = useRef(null)
  const [mode, setMode] = useState('idle') // 'idle' = diam, 'move' = bisa gerak
  const isMove = mode === 'move'
  const [resetKey, setResetKey] = useState(0)
  const ui = useUI()

  useEffect(() => {
    if (!isMove) {
      GRIND.on = false // TAMBAH
      BREW.on = false
      STEAM.on = false
      STEAM.holding = false
      setUI({ menu: null, focus: null, bean: false })
    }
  }, [isMove])

  // kunci scroll halaman selama mode gerak
  useEffect(() => {
    if (!isMove) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [isMove])

  return (
    <section id="hero" className="relative h-svh w-full overflow-hidden bg-neutral-950">
      {/* touch-action none saat mode gerak supaya drag di layar sentuh tidak men-scroll halaman */}
      <div className="absolute inset-0" style={{ touchAction: isMove ? 'none' : 'auto' }}>
        <Canvas
          frameloop="demand"
          dpr={[1, 1.5]}
          camera={{ position: [0, 2, 6], fov: 45 }}
          gl={{
            antialias: true, // bisa ganti ke !LOW_END klo mo lbh enteng di mobile
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 0.6,
          }}
          onPointerMissed={() => {
            if (!uiState.held) setUI({ menu: null })
          }}
        >
          <ambientLight intensity={0.45} color="#fff6ea" />

          <directionalLight position={[4.5, 6, 5]} intensity={2.2} color="#fff1dc" />

          <Suspense fallback={null}>
            <Background />
            <group ref={focusRef}>
              <Table />
              <Model itemId="porta" mode={mode} resetKey={resetKey} />
              <Mug itemId="mug1" mode={mode} resetKey={resetKey} />
              <Mug2 itemId="mug2" mode={mode} resetKey={resetKey} />
              <Scales itemId="scales" mode={mode} resetKey={resetKey} />
              <Filter itemId="filter" mode={mode} resetKey={resetKey} />
              <MilkCup itemId="milkcup" mode={mode} resetKey={resetKey} />
              <Distribution itemId="distribution" mode={mode} resetKey={resetKey} />
              <MiniTable />
              <Weiss itemId="weiss" mode={mode} resetKey={resetKey} />

              <Milk itemId="milk" mode={mode} resetKey={resetKey} />

              <TampPickable itemId="tamp" mode={mode} resetKey={resetKey} />

              <JarPickable itemId="jar1" mode={mode} resetKey={resetKey} />
              <JarSet itemId="jar2" mode={mode} resetKey={resetKey} />
              <PourStream />
              <BeanPicker />

              <MachineZone id="machine1" mode={mode}>
                <Machine />
                <MachinePipe />
                <MachineButton1 />
                <MachineButton2 />
                <MachineButton3 />
              </MachineZone>

              <MachineZone id="machine2" mode={mode}>
                <Machine2 />
                <Machine2Funnel />
                <HopperBeans />
                <Machine2Funnel2 />
                <Machine2Lid resetKey={resetKey} />
                <Machine2Button1 />
                <Machine2Button2 />
                <Machine2Button3 />
              </MachineZone>
            </group>
            <CameraRig targetRef={focusRef} mode={mode} />
            <GrindFx /> 
            <BrewFx />
            <MilkFx />
            <SteamFx />
            <MenuAnchor />
            <InspectDim />
            <Environment preset="apartment" environmentIntensity={0.65} />
          </Suspense>
          <ModeSync mode={mode} />
        </Canvas>
      </div>

      {/* UI mode diam: judul, tombol, dan teks scroll */}
      <div
        aria-hidden={isMove}
        className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-between p-8 text-white transition-opacity duration-500 ${
          isMove ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <div className="flex flex-col items-center gap-6">
          <h1 className="text-5xl font-bold tracking-tight md:text-8xl">COFFEE</h1>
          <button
            type="button"
            onClick={() => setMode('move')}
            tabIndex={isMove ? -1 : 0}
            className={`rounded-full bg-neutral-900/85 px-6 py-2.5 text-sm font-medium text-white backdrop-blur transition hover:bg-neutral-900 ${
              isMove ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
          >
            Mulai bermain
          </button>
        </div>
        <p className="text-sm text-neutral-400">Scroll ke bawah ↓</p>
      </div>

      {/* tombol kanan atas: reset + kembali, hanya tampil di mode gerak */}
      <div
        className={`absolute right-6 top-6 flex gap-2 transition-opacity duration-500 ${
          isMove && !ui.inspecting ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <button
          type="button"
          onClick={() => setResetKey((k) => k + 1)}
          tabIndex={isMove ? 0 : -1}
          className="rounded-full bg-neutral-900/85 px-5 py-2.5 text-sm font-medium text-white backdrop-blur transition hover:bg-neutral-900"
        >
          ↺ Reset
        </button>
        <button
          type="button"
          onClick={() => setMode('idle')}
          aria-label="Kembali ke mode diam"
          tabIndex={isMove ? 0 : -1}
          className="rounded-full bg-neutral-900/85 px-5 py-2.5 text-sm font-medium text-white backdrop-blur transition hover:bg-neutral-900"
        >
          ← Kembali
        </button>
      </div>
      {/* bawah tengah: Lihat/Kembali + aksi tutup toples */}
  <div
    className={`absolute bottom-8 left-1/2 flex -translate-x-1/2 gap-3 transition-opacity duration-300 ${
      isMove && ui.held && !ui.menu && !ui.focus ? 'opacity-100' : 'pointer-events-none opacity-0'
    }`}
  >
  <button
    type="button"
    disabled={ui.busy}
    tabIndex={isMove && ui.held ? 0 : -1}
    onClick={() => {
      if (ui.inspecting) {
        JAR_ACTIONS.current?.setView('jar')
        endDistribute()
      }
      setUI({ inspecting: !ui.inspecting })
    }}
    className="rounded-full bg-neutral-900/85 px-7 py-3 text-sm font-medium text-white backdrop-blur transition hover:bg-neutral-900 disabled:opacity-40"
  >
    {ui.inspecting ? '← Kembali' : 'Lihat'}
  </button>
  {/* TAMBAH mulai dari sini */}
  {ui.inspecting && ui.item === 'porta' && (
    <button
      type="button"
      disabled={PORTA.grams <= 0}
      onClick={() => {
        PORTA.grams = 0
        PORTA.smooth = 0
        PORTA.level = 0
        PORTA.packed = 0
        refresh()
      }}
      className="whitespace-nowrap rounded-full bg-neutral-900/85 px-7 py-3 text-sm font-medium text-white backdrop-blur disabled:opacity-40"
    >
      Kosongkan portafilter ({PORTA.grams.toFixed(1)} g)
    </button>
  )}

  {ui.inspecting && ui.item === 'porta' && PORTA.filter && (
    <button
      type="button"
      onClick={removeFilter}
      className="whitespace-nowrap rounded-full bg-neutral-900/85 px-7 py-3 text-sm font-medium text-white backdrop-blur"
    >
      Lepaskan filter
    </button>
  )}

    {ui.inspecting && ui.item === 'mug1' && CUP.level > 0 && (
      <button
        type="button"
        onClick={() => {
          CUP.level = 0
          CUP.coffee = 0
          CUP.milk = 0
          refresh()
        }}
        className="whitespace-nowrap rounded-full bg-neutral-900/85 px-7 py-3 text-sm font-medium text-white backdrop-blur"
      >
        Kosongkan mug
      </button>
    )}

  {ui.inspecting && ui.jar && ui.jar.lidOn && (
    <button
      type="button"
      disabled={ui.busy}
      onClick={() => JAR_ACTIONS.current?.removeLid()}
      className="rounded-full bg-neutral-900/85 px-7 py-3 text-sm font-medium text-white backdrop-blur transition hover:bg-neutral-900 disabled:opacity-40"
    >
      Buka tutup
    </button>
  )}

    {ui.inspecting && ui.jar && !ui.jar.lidOn && (
      <button
        type="button"
        onClick={() => JAR_ACTIONS.current?.attachLid()}
        className="rounded-full bg-neutral-900/85 px-7 py-3 text-sm font-medium text-white backdrop-blur transition hover:bg-neutral-900"
      >
        Pasang kembali
      </button>
    )}
  </div>

  {/* chevron: ganti tampilan toples <-> tutup (hanya saat tutup sudah dicopot) */}
  {ui.inspecting &&
    ui.jar &&
    !ui.jar.lidOn &&
    (ui.jar.view === 'jar' ? (
      <button
        type="button"
        aria-label="Lihat tutup"
        onClick={() => JAR_ACTIONS.current?.setView('lid')}
        className="absolute right-6 top-1/2 h-12 w-12 -translate-y-1/2 rounded-full bg-neutral-900/85 text-2xl text-white backdrop-blur transition hover:bg-neutral-900"
      >
        ›
      </button>
    ) : (
      <button
        type="button"
        aria-label="Lihat toples"
        onClick={() => JAR_ACTIONS.current?.setView('jar')}
        className="absolute left-6 top-1/2 h-12 w-12 -translate-y-1/2 rounded-full bg-neutral-900/85 text-2xl text-white backdrop-blur transition hover:bg-neutral-900"
      >
        ‹
      </button>
    ))}
    {/* bundaran + tombol interaksi */}
    <div ref={(el) => (MENU_EL.current = el)} className="absolute left-0 top-0 z-10">
      {ui.menu && (
        <>
          <span className="pointer-events-none absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-lg" />
          {ui.menu.actions.map((a) => {
            const LONG = 20
            const isBottom = (x) => x.bottom || x.label.length > LONG       // TAMBAH
            const isLong = isBottom(a)                                      // UBAH
            const group = ui.menu.actions.filter((b) => isBottom(b) === isLong) // UBAH
            const n = group.indexOf(a)
            const rad = ((n - (group.length - 1) / 2) * 100 * Math.PI) / 180
            return (
              <button
                key={a.label}
                type="button"
                onClick={a.run}
                style={
                  isLong
                    ? { left: 0, top: 80 + n * 48 } // di bawah bundaran
                    : { left: Math.sin(rad) * 80, top: -Math.cos(rad) * 80 } // melingkar seperti biasa
                }
                className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-neutral-900/85 px-5 py-2.5 text-sm font-medium text-white backdrop-blur hover:bg-neutral-900"
              >
                {a.label}
              </button>
            )
          })}
        </>
      )}
    </div>

    {(ui.focus || ui.bean) && (
      <div className="absolute bottom-8 left-1/2 flex -translate-x-1/2 gap-3">
        {ui.focus && (
          <button
            type="button"
            onClick={() => setUI({ focus: null, menu: null })}
            className="rounded-full bg-neutral-900/85 px-7 py-3 text-sm font-medium text-white backdrop-blur"
          >
            ← Kembali
          </button>
        )}
        {ui.bean && (
          <button
            type="button"
            onClick={() => setUI({ bean: false })}
            className="rounded-full bg-neutral-900/85 px-7 py-3 text-sm font-medium text-white backdrop-blur"
          >
            Buang biji
          </button>
        )}
      </div>
    )}
    </section>
  )
}