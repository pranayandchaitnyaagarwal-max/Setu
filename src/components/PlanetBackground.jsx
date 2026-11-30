'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader'

const ASSET_BASE_URL = 'https://api.getlayers.ai/storage/v1/object/public/public/assets/ascend-d9857ad1f2'
const PLANET_GLB = ASSET_BASE_URL + '/planet.glb'
const PLANET_LIGHTS_GLB = ASSET_BASE_URL + '/planet-lights.glb'

export default function PlanetBackground({ fixed = true }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const isDark = () => document.documentElement.classList.contains('dark')

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputEncoding = THREE.sRGBEncoding
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 200)
    camera.position.set(0, 0, 8)

    const ambient = new THREE.AmbientLight(0xffffff, 0.6)
    const dir = new THREE.DirectionalLight(0xffffff, 1.2)
    dir.position.set(3, 5, 4)
    const rim = new THREE.DirectionalLight(0x88aaff, 0.6)
    rim.position.set(-3, 2, -4)
    scene.add(ambient, dir, rim)

    const worldGroup = new THREE.Group()
    scene.add(worldGroup)
    worldGroup.position.set(0, -2.2, 0)
    worldGroup.scale.setScalar(1.5)

    const planetGroup = new THREE.Group()
    planetGroup.rotation.z = 0.37
    worldGroup.add(planetGroup)

    const draco = new DRACOLoader()
    draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.5/')
    const gltfLoader = new GLTFLoader()
    gltfLoader.setDRACOLoader(draco)

    let planetMesh = null
    let lightsMesh = null
    let frameId

    gltfLoader.load(PLANET_GLB, (gltf) => {
      const mesh = gltf.scene.children[0].isMesh ? gltf.scene.children[0] : gltf.scene.children[0].children[0]
      mesh.geometry.computeBoundingSphere()
      const r = mesh.geometry.boundingSphere.radius
      mesh.scale.setScalar(1.95 / r)
      planetMesh = mesh
      planetGroup.add(mesh)
    })

    gltfLoader.load(PLANET_LIGHTS_GLB, (gltf) => {
      const mesh = gltf.scene.children[0].isMesh ? gltf.scene.children[0] : gltf.scene.children[0].children[0]
      mesh.geometry.computeBoundingSphere()
      const r = mesh.geometry.boundingSphere.radius
      mesh.scale.setScalar(1.95 / r)
      // additive city lights
      const mat = mesh.material.clone()
      mat.blending = THREE.AdditiveBlending
      mat.depthWrite = false
      mat.transparent = true
      mesh.material = mat
      mesh.visible = isDark()
      lightsMesh = mesh
      planetGroup.add(mesh)
    })

    // stars
    const starGeo = new THREE.BufferGeometry()
    const starPos = new Float32Array(600 * 3)
    for (let i = 0; i < 600; i++) {
      const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = Math.sqrt(1 - u * u)
      starPos[i * 3] = r * Math.cos(th) * 90
      starPos[i * 3 + 1] = u * 90
      starPos[i * 3 + 2] = r * Math.sin(th) * 90
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3))
    const starMat = new THREE.PointsMaterial({ color: 0xcfe0ff, size: 0.15, transparent: true, opacity: 0.8, sizeAttenuation: true })
    const starPoints = new THREE.Points(starGeo, starMat)
    scene.add(starPoints)

    const obs = new MutationObserver(() => {
      if (lightsMesh) lightsMesh.visible = isDark()
    })
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

    let last = performance.now()
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now
      worldGroup.rotation.y += dt * 0.03
      starPoints.rotation.y += dt * 0.005
      renderer.render(scene, camera)
      frameId = requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)

    function onResize() {
      const w = window.innerWidth, h = window.innerHeight
      camera.aspect = w / h; camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', onResize)
    onResize()

    return () => {
      cancelAnimationFrame(frameId)
      obs.disconnect()
      window.removeEventListener('resize', onResize)
      renderer.dispose()
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      style={{ position: fixed ? 'fixed' : 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', zIndex: 0, pointerEvents: 'none' }}
    />
  )
}
