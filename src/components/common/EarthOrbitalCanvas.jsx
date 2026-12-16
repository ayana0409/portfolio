import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import {
  earthVertexShader,
  earthFragmentShader,
  atmosphereVertexShader,
  atmosphereFragmentShader,
  starfieldVertexShader,
  starfieldFragmentShader,
  sunVertexShader,
  sunFragmentShader,
} from './earthShaders'

gsap.registerPlugin(ScrollTrigger)

// Set to true after running scripts/compress-earth-ktx2.ps1 to prioritize GPU-native .ktx2 (UASTC)
const PREFER_KTX2 = false

// Large monumental radius so Hero and Contact show a wide SpaceX horizon curve occupying ~1/3 of the viewport
const EARTH_RADIUS = 5.4
const VIETNAM_LAT = 10.04 // Can Tho, Vietnam (Mekong Delta)
const VIETNAM_LON = 105.75

/**
 * Smooth Hermite interpolation matching GLSL smoothstep(edge0, edge1, x).
 */
function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

/**
 * Converts geographic latitude/longitude (degrees) into local Three.js SphereGeometry coordinates.
 * Matches standard NASA / Solar System Scope equirectangular UV projection.
 */
function latLonToVector3(latDeg, lonDeg, radius) {
  const theta = (90 - latDeg) * (Math.PI / 180)
  const phi = (lonDeg + 180) * (Math.PI / 180)
  return new THREE.Vector3(
    -radius * Math.sin(theta) * Math.cos(phi),
    radius * Math.cos(theta),
    radius * Math.sin(theta) * Math.sin(phi)
  )
}

/**
 * Creates a 1x1 dark placeholder texture so the shader renders cleanly before network textures finish.
 */
function createPlaceholderTexture(r, g, b, isSRGB = false) {
  const data = new Uint8Array([r, g, b, 255])
  const tex = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat)
  tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * Loads an Earth texture map with optional KTX2Loader priority and automatic JPEG fallback.
 */
async function loadEarthMap({ ktx2Loader, texLoader, baseUrl, name, isSRGB, repeatX, maxAniso }) {
  const applySettings = (tex) => {
    tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace
    tex.anisotropy = Math.min(8, maxAniso)
    if (repeatX) {
      tex.wrapS = THREE.RepeatWrapping
      tex.wrapT = THREE.ClampToEdgeWrapping
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping
      tex.wrapT = THREE.ClampToEdgeWrapping
    }
    tex.needsUpdate = true
    return tex
  }

  if (PREFER_KTX2 && ktx2Loader) {
    try {
      const ktx2Tex = await ktx2Loader.loadAsync(`${baseUrl}textures/earth/${name}.ktx2`)
      return applySettings(ktx2Tex)
    } catch {
      // Gracefully fall back to standard image texture if .ktx2 is unavailable
    }
  }

  const fallbackTex = await texLoader.loadAsync(`${baseUrl}textures/earth/${name}.jpg`)
  return applySettings(fallbackTex)
}

/**
 * EarthOrbitalCanvas Component
 *
 * Persistent full-viewport WebGL 3D Earth & Starfield choreography:
 * - Hero (p ~ 0.0): Monumental Night-side Earth occupying the bottom 1/3 of the viewport
 * - About (p ~ 0.2): Camera pans downward to reveal Vietnam with a glowing 3D orbital beacon marker
 * - Skills (p ~ 0.4): Holds the calm orbital framing steady without jarring camera motion
 * - Contact (p ~ 1.0): Sunlit Daytime Earth occupying the top 1/3 of the viewport with the Sun shining from below
 */
export default function EarthOrbitalCanvas() {
  const canvasRef = useRef(null)
  const vietnamLabelRef = useRef(null)
  const [webglFailed, setWebglFailed] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const isFinePointer =
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: fine)').matches

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      })
    } catch {
      setWebglFailed(true)
      return
    }

    const baseUrl = import.meta.env.BASE_URL.endsWith('/')
      ? import.meta.env.BASE_URL
      : `${import.meta.env.BASE_URL}/`

    // Deep space void + ACES Filmic tone mapping (ambientLight = 0 inside custom shader)
    renderer.setClearColor(0x020408, 1)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.08
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(window.innerWidth, window.innerHeight, false)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      42,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      250
    )

    const isMobile = window.innerWidth < 768
    const sphereSegments = isMobile ? 64 : 128

    // Placeholders keep initial frames crisp while high-res maps stream in
    const dayPlaceholder = createPlaceholderTexture(6, 16, 34, true)
    const nightPlaceholder = createPlaceholderTexture(2, 4, 8, true)
    const specularPlaceholder = createPlaceholderTexture(140, 140, 140, false)
    const cloudsPlaceholder = createPlaceholderTexture(0, 0, 0, false)

    const sunDirection = new THREE.Vector3(-0.15, 0.35, -0.92).normalize()

    // ── 1. Earth Group (Surface + Outer Atmosphere Halo + Vietnam 3D Marker) ─
    const earthGroup = new THREE.Group()
    earthGroup.position.set(0, -6.55, 0)
    scene.add(earthGroup)

    const earthGeometry = new THREE.SphereGeometry(EARTH_RADIUS, sphereSegments, sphereSegments)
    const earthMaterial = new THREE.ShaderMaterial({
      vertexShader: earthVertexShader,
      fragmentShader: earthFragmentShader,
      uniforms: {
        uDayTexture: { value: dayPlaceholder },
        uNightTexture: { value: nightPlaceholder },
        uSpecularTexture: { value: specularPlaceholder },
        uCloudsTexture: { value: cloudsPlaceholder },
        uSunDirection: { value: sunDirection.clone() },
        uTime: { value: 0 },
        uNightIntensity: { value: 1.65 },
        uDayExposure: { value: 1.08 },
      },
    })

    const earthMesh = new THREE.Mesh(earthGeometry, earthMaterial)
    earthGroup.add(earthMesh)

    // Compute exact Y rotation that aligns Vietnam (10.04°N, 105.75°E) cleanly at ~72% width (right of bio, well inside viewport)
    const vietnamLocalPos = latLonToVector3(VIETNAM_LAT, VIETNAM_LON, EARTH_RADIUS)
    const vietnamAzimuth = Math.atan2(vietnamLocalPos.x, vietnamLocalPos.z)
    const VIETNAM_TARGET_ROT_Y = -vietnamAzimuth + 0.14

    // 3D Orbital Beacon Marker pinned directly onto Vietnam's geographic coordinates on earthMesh
    const vietnamMarkerGroup = new THREE.Group()
    vietnamMarkerGroup.position.copy(vietnamLocalPos)
    const vietnamNormal = vietnamLocalPos.clone().normalize()
    vietnamMarkerGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vietnamNormal)
    earthMesh.add(vietnamMarkerGroup)

    const beaconCoreGeo = new THREE.SphereGeometry(0.055, 16, 16)
    const beaconCoreMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
    const beaconCore = new THREE.Mesh(beaconCoreGeo, beaconCoreMat)
    beaconCore.position.y = 0.02
    vietnamMarkerGroup.add(beaconCore)

    const beaconBeamGeo = new THREE.CylinderGeometry(0.006, 0.016, 0.55, 12)
    const beaconBeamMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const beaconBeam = new THREE.Mesh(beaconBeamGeo, beaconBeamMat)
    beaconBeam.position.y = 0.29
    vietnamMarkerGroup.add(beaconBeam)

    const beaconRingGeo = new THREE.RingGeometry(0.085, 0.12, 32)
    const beaconRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const beaconRing = new THREE.Mesh(beaconRingGeo, beaconRingMat)
    beaconRing.rotation.x = -Math.PI / 2
    beaconRing.position.y = 0.025
    vietnamMarkerGroup.add(beaconRing)

    // Invisible anchor at the tip of the beacon for projecting the 2D HUD label
    const beaconTipAnchor = new THREE.Object3D()
    beaconTipAnchor.position.set(0, 0.62, 0)
    vietnamMarkerGroup.add(beaconTipAnchor)

    // Outer Atmosphere Halo (BackSide smooth inward Fresnel falloff)
    const atmosphereGeometry = new THREE.SphereGeometry(
      EARTH_RADIUS * 1.055,
      isMobile ? 48 : 80,
      isMobile ? 48 : 80
    )
    const atmosphereMaterial = new THREE.ShaderMaterial({
      vertexShader: atmosphereVertexShader,
      fragmentShader: atmosphereFragmentShader,
      side: THREE.BackSide,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        uSunDirection: { value: sunDirection.clone() },
        uDayProgress: { value: 0 },
      },
    })
    const atmosphereMesh = new THREE.Mesh(atmosphereGeometry, atmosphereMaterial)
    earthGroup.add(atmosphereMesh)

    // ── 2. 3D Starfield (Counter-rotates at -15% of Earth's rotation.x) ──────
    const starCount = isMobile ? 1100 : 2600
    const starPositions = new Float32Array(starCount * 3)
    const starSizes = new Float32Array(starCount)
    const starPhases = new Float32Array(starCount)
    const starBrightness = new Float32Array(starCount)

    for (let i = 0; i < starCount; i++) {
      const u = Math.random()
      const v = Math.random()
      const theta = 2 * Math.PI * u
      const phi = Math.acos(2 * v - 1)
      const r = 45 + Math.random() * 55

      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      starPositions[i * 3 + 2] = r * Math.cos(phi)

      starSizes[i] = 0.65 + Math.pow(Math.random(), 2.4) * 2.2
      starPhases[i] = Math.random() * Math.PI * 2
      starBrightness[i] = 0.25 + Math.random() * 0.72
    }

    const starGeometry = new THREE.BufferGeometry()
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3))
    starGeometry.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1))
    starGeometry.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1))
    starGeometry.setAttribute('aBrightness', new THREE.BufferAttribute(starBrightness, 1))

    const starMaterial = new THREE.ShaderMaterial({
      vertexShader: starfieldVertexShader,
      fragmentShader: starfieldFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uTime: { value: 0 },
        uOpacity: { value: 0.95 },
      },
    })
    const starfield = new THREE.Points(starGeometry, starMaterial)
    scene.add(starfield)

    // ── 3. Lower Solar Corona Billboard (Shines upward from below Contact's top-1/3 Earth) ─
    const sunGeometry = new THREE.PlaneGeometry(7.2, 7.2)
    const sunMaterial = new THREE.ShaderMaterial({
      vertexShader: sunVertexShader,
      fragmentShader: sunFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uOpacity: { value: 0 },
        uTime: { value: 0 },
      },
    })
    const sunMesh = new THREE.Mesh(sunGeometry, sunMaterial)
    sunMesh.visible = false
    scene.add(sunMesh)

    // ── 4. Async Texture Loading (KTX2Loader + JPEG Fallback) ────────────────
    const ktx2Loader = new KTX2Loader()
    ktx2Loader.setTranscoderPath(`${baseUrl}basis/`)
    ktx2Loader.detectSupport(renderer)

    const texLoader = new THREE.TextureLoader()
    const loadedTextures = []
    let isDisposed = false
    const maxAniso = renderer.capabilities.getMaxAnisotropy()

    Promise.all([
      loadEarthMap({ ktx2Loader, texLoader, baseUrl, name: 'earth_day', isSRGB: true, repeatX: false, maxAniso }),
      loadEarthMap({ ktx2Loader, texLoader, baseUrl, name: 'earth_night', isSRGB: true, repeatX: false, maxAniso }),
      loadEarthMap({ ktx2Loader, texLoader, baseUrl, name: 'earth_specular', isSRGB: false, repeatX: false, maxAniso }),
      loadEarthMap({ ktx2Loader, texLoader, baseUrl, name: 'earth_clouds', isSRGB: false, repeatX: true, maxAniso }),
    ])
      .then(([dayTex, nightTex, specTex, cloudsTex]) => {
        if (isDisposed) {
          dayTex.dispose()
          nightTex.dispose()
          specTex.dispose()
          cloudsTex.dispose()
          return
        }
        loadedTextures.push(dayTex, nightTex, specTex, cloudsTex)
        earthMaterial.uniforms.uDayTexture.value = dayTex
        earthMaterial.uniforms.uNightTexture.value = nightTex
        earthMaterial.uniforms.uSpecularTexture.value = specTex
        earthMaterial.uniforms.uCloudsTexture.value = cloudsTex

        if (prefersReducedMotion) {
          renderer.render(scene, camera)
        }
      })
      .catch(() => {
        // Keep placeholders safely if offline
      })

    // ── 5. ScrollTrigger + Delta-Time Lerp & Section Milestones ──────────────
    // Compute exact normalized progress for key sections so the choreography aligns even if section heights vary
    const getSectionMilestones = () => {
      const doc = document.documentElement
      const scrollable = Math.max(1, doc.scrollHeight - window.innerHeight)
      const norm = (id, fallback) => {
        const el = document.getElementById(id)
        return el ? Math.max(0, Math.min(1, el.offsetTop / scrollable)) : fallback
      }
      return {
        about: norm('about', 0.2),
        skills: norm('skills', 0.4),
        projects: norm('projects', 0.8),
        contact: norm('contact', 1.0),
      }
    }

    let milestones = getSectionMilestones()

    const computeScrollProgress = () => {
      const doc = document.documentElement
      const scrollable = Math.max(1, doc.scrollHeight - window.innerHeight)
      const y = window.scrollY || doc.scrollTop || 0
      return Math.max(0, Math.min(1, y / scrollable))
    }

    let targetProgress = computeScrollProgress()
    let currentProgress = targetProgress

    let targetPointerX = 0
    let targetPointerY = 0
    let currentPointerX = 0
    let currentPointerY = 0

    const scrollTrigger = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        targetProgress = self.progress
      },
    })

    const handleScrollFallback = () => {
      targetProgress = computeScrollProgress()
    }
    window.addEventListener('scroll', handleScrollFallback, { passive: true })

    const handlePointerMove = (e) => {
      targetPointerX = (e.clientX / window.innerWidth - 0.5) * 2
      targetPointerY = (e.clientY / window.innerHeight - 0.5) * 2
    }
    if (isFinePointer && !prefersReducedMotion) {
      window.addEventListener('pointermove', handlePointerMove, { passive: true })
    }

    // Reusable vectors to avoid per-frame allocations
    const lookTarget = new THREE.Vector3()
    const tempSunDir = new THREE.Vector3()
    const tipWorldPos = new THREE.Vector3()
    const projectedTip = new THREE.Vector3()

    const applySceneState = (p, elapsed, px, py) => {
      const mobileNow = window.innerWidth < 768
      const aboutP = milestones.about
      const contactStart = Math.max(milestones.projects - 0.04, 0.72)

      // Phase weights:
      // 1) heroToAbout: 0 at Hero (bottom 1/3) -> 1 at About (camera pans down to Vietnam) -> stays 1 through Skills
      const heroToAbout = smoothstep(0.01, Math.max(0.16, aboutP), p)
      // 2) toContact: 0 through Skills/Projects -> 1 at Contact (top 1/3 sunlit Earth + Sun shining below)
      const toContact = smoothstep(contactStart, Math.min(1.0, milestones.contact), p)

      // A. Earth position:
      //    - Hero (0.0): bottom 1/3 of screen (earthY = -6.55)
      //    - About & Skills (0.2 -> 0.7): remains anchored while camera pans down smoothly
      //    - Contact (1.0): rises smoothly to top 1/3 of screen (earthY = +6.55)
      const earthY = THREE.MathUtils.lerp(-6.55, 6.55, toContact)
      earthGroup.position.set(0, earthY, 0)

      // B. Earth rotation:
      //    - Hero (0.0): gentle tilt showing dense night-side city lights on the bottom-1/3 cap
      //    - About (0.2): negative X tilt (-0.38 rad) lifts Vietnam (10.04°N) directly into the upper-right focal zone
      //    - Contact (1.0): rolls into mid-latitude sunlit blue oceans & clouds on the top-1/3 curve
      const heroRotX = 0.22
      const aboutRotX = -0.38
      const contactRotX = -0.62
      const earthRotX =
        THREE.MathUtils.lerp(heroRotX, aboutRotX, heroToAbout) +
        (contactRotX - aboutRotX) * toContact
      earthMesh.rotation.x = earthRotX

      // Keep Vietnam centered during About; allow subtle orbital drift away from About
      const aboutMarkerFadeIn = smoothstep(aboutP * 0.45, aboutP * 0.92, p)
      const aboutMarkerFadeOut = 1.0 - smoothstep(aboutP + 0.09, Math.max(aboutP + 0.17, milestones.skills - 0.02), p)
      const vietnamFocus = Math.max(0, Math.min(1, aboutMarkerFadeIn * aboutMarkerFadeOut))

      const driftSpin = prefersReducedMotion ? 0 : elapsed * 0.008 * (1.0 - vietnamFocus * 0.85)
      const heroRotY = VIETNAM_TARGET_ROT_Y - 0.32
      const contactRotY = VIETNAM_TARGET_ROT_Y + 0.35
      earthMesh.rotation.y =
        THREE.MathUtils.lerp(heroRotY, VIETNAM_TARGET_ROT_Y, heroToAbout) +
        (contactRotY - VIETNAM_TARGET_ROT_Y) * toContact +
        driftSpin
      earthMesh.rotation.z = THREE.MathUtils.lerp(0.08, 0.0, heroToAbout) * (1.0 - toContact)

      // C. Starfield counter-rotates at -15% of Earth's rotation.x delta for deep 3D parallax
      const earthDeltaX = earthRotX - heroRotX
      starfield.rotation.x = -earthDeltaX * 0.15
      starfield.rotation.y = prefersReducedMotion ? 0 : elapsed * 0.002

      // D. Camera choreography:
      //    - Hero: camY = 0.0, camZ = 8.4 -> Earth curves gracefully across the bottom 1/3 of the viewport
      //    - About & Skills: camera pans downward (camY -> -3.45, lookY -> -4.55) revealing Vietnam clearly
      //    - Contact: camera settles at camY = 0.0, camZ = 8.4 -> Earth sits cleanly in the top 1/3
      const baseZ = mobileNow ? 9.8 : 8.45
      const aboutCamY = mobileNow ? -3.15 : -3.45
      const aboutCamZ = mobileNow ? 9.1 : 7.85
      const aboutLookY = mobileNow ? -4.2 : -4.45

      const camY = THREE.MathUtils.lerp(0.0, aboutCamY, heroToAbout) * (1.0 - toContact)
      const camZ =
        THREE.MathUtils.lerp(baseZ, aboutCamZ, heroToAbout) +
        (baseZ - aboutCamZ) * toContact
      const lookY = THREE.MathUtils.lerp(0.0, aboutLookY, heroToAbout) * (1.0 - toContact)

      camera.position.set(px * 0.25, camY - py * 0.14, camZ)
      lookTarget.set(px * 0.08, lookY, 0)
      camera.lookAt(lookTarget)

      // E. Lighting & Sun direction:
      //    - Hero (0.0): Pure deep Night (negative Y & Z so the entire visible top cap stays Black Marble night)
      //    - About & Skills (0.2 -> 0.7): Moody orbital twilight grazing Southeast Asia so Vietnam & beacon pop cleanly
      //    - Contact (1.0): Bright Daylight illuminated FROM BELOW (y = -0.62, z = +0.76) onto the top-1/3 Earth
      const nightSun = { x: -0.12, y: -0.45, z: -0.88 }
      const aboutSun = { x: 0.48, y: -0.10, z: -0.28 }
      const contactSun = { x: 0.06, y: -0.62, z: 0.78 }

      const sx =
        THREE.MathUtils.lerp(nightSun.x, aboutSun.x, heroToAbout) +
        (contactSun.x - aboutSun.x) * toContact
      const sy =
        THREE.MathUtils.lerp(nightSun.y, aboutSun.y, heroToAbout) +
        (contactSun.y - aboutSun.y) * toContact
      const sz =
        THREE.MathUtils.lerp(nightSun.z, aboutSun.z, heroToAbout) +
        (contactSun.z - aboutSun.z) * toContact

      tempSunDir.set(sx, sy, sz).normalize()
      earthMaterial.uniforms.uSunDirection.value.copy(tempSunDir)
      atmosphereMaterial.uniforms.uSunDirection.value.copy(tempSunDir)
      atmosphereMaterial.uniforms.uDayProgress.value = toContact

      // F. Contact Sun Corona shining FROM BELOW the top-1/3 daytime Earth's lower horizon
      const sunVisibility = smoothstep(0.76, 0.98, p)
      sunMaterial.uniforms.uOpacity.value = sunVisibility
      sunMesh.visible = sunVisibility > 0.005

      const sunY = THREE.MathUtils.lerp(-1.8, mobileNow ? 0.45 : 0.32, sunVisibility)
      sunMesh.position.set(px * 0.2, sunY - py * 0.1, 1.2)
      sunMesh.lookAt(camera.position)

      // Gently dim starfield when entering sunlit Contact
      starMaterial.uniforms.uOpacity.value = THREE.MathUtils.lerp(0.95, 0.26, sunVisibility)

      // G. Vietnam 3D Marker animation & 2D HUD Label projection (visible during About section)
      const markerAlpha = vietnamFocus
      beaconCoreMat.opacity = markerAlpha * 0.98
      beaconBeamMat.opacity = markerAlpha * 0.85

      const pulseCycle = (elapsed * 0.85) % 1.0
      const pulseScale = 1.0 + pulseCycle * 3.4
      beaconRing.scale.set(pulseScale, pulseScale, 1)
      beaconRingMat.opacity = markerAlpha * (1.0 - pulseCycle) * 0.85

      if (vietnamLabelRef.current) {
        if (markerAlpha > 0.02) {
          earthGroup.updateMatrixWorld(true)
          beaconTipAnchor.getWorldPosition(tipWorldPos)
          projectedTip.copy(tipWorldPos).project(camera)

          const isInFront = projectedTip.z >= -1 && projectedTip.z <= 1
          if (isInFront) {
            const rawX = (projectedTip.x * 0.5 + 0.5) * window.innerWidth
            const rawY = (-projectedTip.y * 0.5 + 0.5) * window.innerHeight
            const screenX = Math.max(96, Math.min(window.innerWidth - 96, rawX))
            const screenY = Math.max(88, Math.min(window.innerHeight - 120, rawY))
            vietnamLabelRef.current.style.opacity = String(markerAlpha)
            vietnamLabelRef.current.style.transform = `translate3d(${screenX.toFixed(1)}px, ${screenY.toFixed(1)}px, 0) translate(-50%, -100%)`
          } else {
            vietnamLabelRef.current.style.opacity = '0'
          }
        } else {
          vietnamLabelRef.current.style.opacity = '0'
        }
      }

      // Update shader time uniforms
      earthMaterial.uniforms.uTime.value = elapsed
      starMaterial.uniforms.uTime.value = elapsed
      sunMaterial.uniforms.uTime.value = elapsed
    }

    // ── 6. Resize, Modal Pause & Render Loop ─────────────────────────────────
    const handleResize = () => {
      const w = window.innerWidth
      const h = Math.max(1, window.innerHeight)
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
      starMaterial.uniforms.uPixelRatio.value = dpr
      milestones = getSectionMilestones()
      ScrollTrigger.refresh()

      if (prefersReducedMotion) {
        applySceneState(targetProgress, 0, 0, 0)
        renderer.render(scene, camera)
      }
    }
    window.addEventListener('resize', handleResize)

    let isModalPaused = document.body.getAttribute('data-modal-open') === 'true'
    const modalObserver = new MutationObserver(() => {
      isModalPaused = document.body.getAttribute('data-modal-open') === 'true'
    })
    modalObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ['data-modal-open'],
    })

    // Render initial frame immediately
    applySceneState(currentProgress, 0, 0, 0)
    renderer.render(scene, camera)

    let rafId = null
    let lastTime = performance.now()
    let elapsed = 0

    const tick = (now) => {
      rafId = requestAnimationFrame(tick)
      if (isModalPaused || document.hidden) {
        lastTime = now
        return
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now
      elapsed += dt

      const scrollDamp = 1 - Math.exp(-6.5 * dt)
      currentProgress += (targetProgress - currentProgress) * scrollDamp

      const pointerDamp = 1 - Math.exp(-4.0 * dt)
      currentPointerX += (targetPointerX - currentPointerX) * pointerDamp
      currentPointerY += (targetPointerY - currentPointerY) * pointerDamp

      applySceneState(currentProgress, elapsed, currentPointerX, currentPointerY)
      renderer.render(scene, camera)
    }

    if (!prefersReducedMotion) {
      rafId = requestAnimationFrame(tick)
    } else {
      const handleReducedScroll = () => {
        applySceneState(computeScrollProgress(), 0, 0, 0)
        renderer.render(scene, camera)
      }
      window.addEventListener('scroll', handleReducedScroll, { passive: true })
      return () => {
        isDisposed = true
        window.removeEventListener('scroll', handleReducedScroll)
        window.removeEventListener('scroll', handleScrollFallback)
        window.removeEventListener('resize', handleResize)
        modalObserver.disconnect()
        scrollTrigger.kill()
        ktx2Loader.dispose()
        loadedTextures.forEach((t) => t.dispose())
        dayPlaceholder.dispose()
        nightPlaceholder.dispose()
        specularPlaceholder.dispose()
        cloudsPlaceholder.dispose()
        earthGeometry.dispose()
        earthMaterial.dispose()
        beaconCoreGeo.dispose()
        beaconCoreMat.dispose()
        beaconBeamGeo.dispose()
        beaconBeamMat.dispose()
        beaconRingGeo.dispose()
        beaconRingMat.dispose()
        atmosphereGeometry.dispose()
        atmosphereMaterial.dispose()
        starGeometry.dispose()
        starMaterial.dispose()
        sunGeometry.dispose()
        sunMaterial.dispose()
        renderer.dispose()
      }
    }

    return () => {
      isDisposed = true
      if (rafId !== null) cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', handleScrollFallback)
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('resize', handleResize)
      modalObserver.disconnect()
      scrollTrigger.kill()
      ktx2Loader.dispose()
      loadedTextures.forEach((t) => t.dispose())
      dayPlaceholder.dispose()
      nightPlaceholder.dispose()
      specularPlaceholder.dispose()
      cloudsPlaceholder.dispose()
      earthGeometry.dispose()
      earthMaterial.dispose()
      beaconCoreGeo.dispose()
      beaconCoreMat.dispose()
      beaconBeamGeo.dispose()
      beaconBeamMat.dispose()
      beaconRingGeo.dispose()
      beaconRingMat.dispose()
      atmosphereGeometry.dispose()
      atmosphereMaterial.dispose()
      starGeometry.dispose()
      starMaterial.dispose()
      sunGeometry.dispose()
      sunMaterial.dispose()
      renderer.dispose()
    }
  }, [])

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none"
        style={{
          zIndex: 'var(--z-bg)',
          background:
            'radial-gradient(ellipse 90% 45% at 50% 105%, rgba(56, 189, 248, 0.22) 0%, #020408 70%)',
        }}
      />
    )
  }

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 w-full h-full pointer-events-none"
        style={{ zIndex: 'var(--z-bg)' }}
      />

      {/* 3D-Projected Orbital Landmark Callout pinned to Vietnam during About section */}
      <div
        ref={vietnamLabelRef}
        aria-hidden="true"
        className="fixed top-0 left-0 pointer-events-none select-none will-change-transform"
        style={{
          zIndex: 'var(--z-bg)',
          opacity: 0,
        }}
      >
        <div
          className="flex items-center gap-2 px-2.5 py-1.5 backdrop-blur-md border"
          style={{
            backgroundColor: 'rgba(2, 4, 8, 0.72)',
            borderColor: 'rgba(56, 189, 248, 0.45)',
          }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full shrink-0"
            style={{
              backgroundColor: '#38bdf8',
              boxShadow: '0 0 8px #38bdf8',
            }}
          />
          <div className="flex flex-col leading-tight">
            <span className="text-[10px] font-mono font-semibold tracking-[0.14em] uppercase text-[#f4f7fb] whitespace-nowrap">
              CAN THO, VIETNAM
            </span>
            <span className="text-[9px] font-mono tracking-[0.1em] text-[#7dd3fc] whitespace-nowrap">
              10.04°N · 105.75°E
            </span>
          </div>
        </div>
      </div>
    </>
  )
}
