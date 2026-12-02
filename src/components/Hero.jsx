import { Suspense, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Canvas, useThree } from '@react-three/fiber'
import { useGLTF, Environment } from '@react-three/drei'

const MODEL_URL = `${import.meta.env.BASE_URL}models/portfilter-v1.glb`
const BG_URL = `${import.meta.env.BASE_URL}models/background-v1.glb`
const TABLE_URL = `${import.meta.env.BASE_URL}models/meja-v1.glb`
const MACHINE_URL = `${import.meta.env.BASE_URL}models/mesin/mesin-v1.glb`

const DEBUG_TABLE = true
const WOOD_MESH_NAME = ''

const FRONT = new THREE.Vector3(0, 0.1, 1)
const FIT_MARGIN = 1.2
const CAMERA_LIFT = 0.6

const WOOD = {
  light: '#F5C46E',
  dark: '#5A3A14',
  along: 10,
  across: 70,
  gain: 0.733,
  octaves: 3,
  contrast: 1.4,
  bias: -0.06,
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

function createWoodMaterial() {
  const material = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0 })
  const uniforms = {
    uWoodLight: { value: new THREE.Color(WOOD.light) },
    uWoodDark: { value: new THREE.Color(WOOD.dark) },
    uWoodFreq: { value: new THREE.Vector3(WOOD.along, WOOD.across, WOOD.across) },
    uWoodOrigin: { value: new THREE.Vector3() },
    uWoodUnit: { value: 1 },
    uWoodGain: { value: WOOD.gain },
    uWoodContrast: { value: WOOD.contrast },
    uWoodBias: { value: WOOD.bias },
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

function useShadows(scene, { cast = true, receive = true } = {}) {
  useEffect(() => {
    scene.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = cast
        obj.receiveShadow = receive
      }
    })
  }, [scene, cast, receive])
}

function Model() {
  const { scene } = useGLTF(MODEL_URL)
  useShadows(scene)
  return <primitive object={scene} />
}

function Background() {
  const { scene } = useGLTF(BG_URL)
  useShadows(scene)
  return <primitive object={scene} />
}

function Table() {
  const { scene } = useGLTF(TABLE_URL)
  const woodMaterial = useMemo(() => createWoodMaterial(), [])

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

    const box = new THREE.Box3()
      targets.forEach((m) => box.expandByObject(m))
      const boxSize = box.getSize(new THREE.Vector3())
      const longIsX = boxSize.x >= boxSize.z
      const wood = woodMaterial.userData.wood
      wood.uWoodOrigin.value.copy(box.min)
      wood.uWoodUnit.value = Math.max(boxSize.x, boxSize.z)
      wood.uWoodFreq.value.set(
        longIsX ? WOOD.along : WOOD.across,
        WOOD.across,
        longIsX ? WOOD.across : WOOD.along
      )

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
  }, [scene, woodMaterial])

  useEffect(() => {
    return () => {
      woodMaterial.dispose()
    }
  }, [woodMaterial])

  useShadows(scene)
  return <primitive object={scene} />
}

function Machine() {
  const { scene } = useGLTF(MACHINE_URL)
  useShadows(scene)
  return <primitive object={scene} />
}

function CameraRig({ targetRef }) {
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)

  useEffect(() => {
    const group = targetRef.current
    if (!group) return

    group.updateWorldMatrix(true, true)
    const box = new THREE.Box3().setFromObject(group)
    if (box.isEmpty()) return

    const center = box.getCenter(new THREE.Vector3())
    const s = box.getSize(new THREE.Vector3())

    const target = new THREE.Vector3(
      center.x,
      center.y + s.y * CAMERA_LIFT,
      center.z
    )

    const fov = THREE.MathUtils.degToRad(camera.fov)
    const aspect = size.width / size.height
    const alongZ = Math.abs(FRONT.z) > 0.5
    const width = alongZ ? s.x : s.z
    const depth = alongZ ? s.z : s.x

    const distForHeight = s.y / 2 / Math.tan(fov / 2)
    const distForWidth = width / 2 / (Math.tan(fov / 2) * aspect)
    const dist = Math.max(distForHeight, distForWidth) * FIT_MARGIN + depth / 2

    const dir = FRONT.clone().normalize()
    camera.position.copy(target).addScaledVector(dir, dist)
    camera.near = dist / 100
    camera.far = dist * 1000
    camera.lookAt(target)
    camera.updateProjectionMatrix()
  }, [camera, size, targetRef])

  return null
}

useGLTF.preload(MODEL_URL)
useGLTF.preload(BG_URL)
useGLTF.preload(TABLE_URL)

export default function Hero() {
  const focusRef = useRef(null)

  return (
    <section id="hero" className="relative h-dvh w-full overflow-hidden bg-neutral-950">
      <div className="absolute inset-0">
        <Canvas
          shadows
          camera={{ position: [0, 2, 6], fov: 45 }}
          dpr={[1, 2]}
          gl={{ toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.75 }}
        >
          <ambientLight intensity={0.45} color="#fff6ea" />

          <directionalLight
            position={[4.5, 6, 5]}
            intensity={2.2}
            color="#fff1dc"
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0004}
            shadow-normalBias={0.02}
            shadow-camera-near={0.5}
            shadow-camera-far={25}
            shadow-camera-left={-6}
            shadow-camera-right={6}
            shadow-camera-top={6}
            shadow-camera-bottom={-6}
          />

          <Suspense fallback={null}>
            <Background />
            <group ref={focusRef}>
              <Table />
              <Model />
              <Machine />
            </group>
            <CameraRig targetRef={focusRef} />
            <Environment preset="apartment" environmentIntensity={0.65} />
          </Suspense>
        </Canvas>
      </div>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between p-8 text-white">
        <h1 className="text-5xl font-bold tracking-tight md:text-8xl">COFFEE</h1>
        <p className="text-sm text-neutral-400">Scroll ke bawah ↓</p>
      </div>
    </section>
  )
}