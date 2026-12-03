'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader'

const ASSET_BASE_URL =
  'https://api.getlayers.ai/storage/v1/object/public/public/assets/ascend-d9857ad1f2'
const PLANET_GLB = ASSET_BASE_URL + '/planet.glb'
const PLANET_LIGHTS_GLB = ASSET_BASE_URL + '/planet-lights.glb'
const PLANET_CLOUDS_PNG = ASSET_BASE_URL + '/planet-clouds.png'

// Day sun (light mode) faces the camera so the visible hemisphere is lit.
// Night sun (dark mode) sits behind/left so the visible hemisphere falls into
// shadow and the baked city-light texture takes over.
const SUN_DAY = new THREE.Vector3(0.45, 0.32, 0.83).normalize()
const SUN_NIGHT = new THREE.Vector3(-0.9, 0.18, 0.4).normalize()

const SNOISE = `vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0); const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy)); vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz); vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy); vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + 1.0 * C.xxx; vec3 x2 = x0 - i2 + 2.0 * C.xxx; vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0/7.0; vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z *ns.z);
  vec4 x_ = floor(j * ns.z); vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ *ns.x + ns.yyyy; vec4 y = y_ *ns.x + ns.yyyy; vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy); vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0; vec4 s1 = floor(b1)*2.0 + 1.0; vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy; vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy,h.x); vec3 p1 = vec3(a0.zw,h.y); vec3 p2 = vec3(a1.xy,h.z); vec3 p3 = vec3(a1.zw,h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.5 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0); m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}`

function hexToVec3(hex) {
  const c = new THREE.Color(hex)
  return new THREE.Vector3(c.r, c.g, c.b)
}

export default function PlanetBackground({ fixed = true }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const isDark = () => document.documentElement.classList.contains('dark')

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.outputEncoding = THREE.sRGBEncoding
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.0

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 200)
    // Closer than a whole-earth framing so India reads at hero scale.
    camera.position.set(0, 0, 5.0)

    // A warm key from the upper right, a cool sky fill and a cool back rim.
    // Lower ambient keeps the terminator dark so the terrain reads as shape
    // instead of a flat pastel disc.
    const ambient = new THREE.AmbientLight(0xffffff, 0.68)
    const key = new THREE.DirectionalLight(0xfff2dc, 1.28)
    key.position.set(5.2, 4.2, 6.5)
    const fill = new THREE.DirectionalLight(0x9fc4ff, 0.3)
    fill.position.set(-7, 1.5, 2.5)
    const rim = new THREE.DirectionalLight(0x8ab8ff, 0.62)
    rim.position.set(-2.5, 2.5, -6)
    scene.add(ambient, key, fill, rim)

    const worldGroup = new THREE.Group()
    scene.add(worldGroup)
    // Offset to the right so the subcontinent sits clear of the centred copy
    // instead of being washed out behind the headline scrim.
    worldGroup.position.set(1.5, -0.55, 0)
    worldGroup.scale.setScalar(1.28)
    // A gentle axial tilt keeps the framing natural without turning India out
    // of the visible hemisphere.
    worldGroup.rotation.z = 0.14

    const planetGroup = new THREE.Group()
    // The hero is about India, not a generic planet. This yaw was found by
    // sweeping the loaded model until the subcontinent faced the camera; the
    // slow drift below is only a couple of degrees either side.
    const INDIA_YAW = 1.55
    planetGroup.rotation.y = INDIA_YAW
    worldGroup.add(planetGroup)

    // Soft atmospheric glow behind the globe.
    const glowMat = new THREE.ShaderMaterial({
      uniforms: {
        uGlow: { value: hexToVec3('#7fb4ff') },
        uIntensity: { value: 1.9 },
      },
      vertexShader:
        'varying vec2 vUv; void main(){ vUv=uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `uniform vec3 uGlow; uniform float uIntensity; varying vec2 vUv;
        void main(){ float d = length(vUv - 0.5) * 2.0; float a = pow(clamp(1.0 - d, 0.0, 1.0), 2.4); gl_FragColor = vec4(uGlow * a * uIntensity, a); }`,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const glowMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), glowMat)
    glowMesh.position.z = -0.75
    glowMesh.scale.setScalar(1.95 * 2.75)
    worldGroup.add(glowMesh)

    // Fresnel atmosphere: a thin blue shell that catches the sun and fades
    // into shadow, giving the globe a real edge instead of a flat cut-out.
    const atmoUniforms = {
      uColor: { value: hexToVec3('#6fb4ff') },
      uIntensity: { value: 0.85 },
      uSunDir: { value: (isDark() ? SUN_NIGHT : SUN_DAY).clone() },
    }
    const atmoMat = new THREE.ShaderMaterial({
      uniforms: atmoUniforms,
      vertexShader: `
        varying vec3 vAtmoNormal;
        varying vec3 vAtmoView;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vAtmoNormal = normalize(normalMatrix * normal);
          vAtmoView = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uIntensity;
        uniform vec3 uSunDir;
        varying vec3 vAtmoNormal;
        varying vec3 vAtmoView;
        void main() {
          float fres = pow(1.0 - abs(dot(vAtmoNormal, vAtmoView)), 3.4);
          float sun = smoothstep(-0.4, 0.5, dot(vAtmoNormal, normalize(uSunDir)));
          float a = fres * uIntensity * mix(0.12, 1.0, sun);
          gl_FragColor = vec4(uColor * a, a);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.FrontSide,
    })
    const atmoMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.95 * 1.018, 96, 96),
      atmoMat
    )
    worldGroup.add(atmoMesh)

    const draco = new DRACOLoader()
    draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.5/')
    const gltfLoader = new GLTFLoader()
    gltfLoader.setDRACOLoader(draco)

    let planetUniforms = null
    let planetMesh = null
    let frameId

    // Load city lights + planet together so the shader always has its night map.
    Promise.all([
      new Promise((resolve, reject) =>
        gltfLoader.load(
          PLANET_LIGHTS_GLB,
          (gltf) => resolve(gltf),
          undefined,
          reject
        )
      ),
      new Promise((resolve, reject) =>
        gltfLoader.load(
          PLANET_GLB,
          (gltf) => resolve(gltf),
          undefined,
          reject
        )
      ),
    ])
      .then(([lightsGltf, planetGltf]) => {
        const lightsScene = lightsGltf.scene.children[0]
        const lightsMesh = lightsScene.isMesh ? lightsScene : lightsScene.children[0]
        const nightTex = lightsMesh.material.map
        if (nightTex) {
          nightTex.wrapS = nightTex.wrapT = THREE.RepeatWrapping
          nightTex.needsUpdate = true
        }

        const planetScene = planetGltf.scene.children[0]
        const mesh = planetScene.isMesh ? planetScene : planetScene.children[0]
        mesh.geometry.computeBoundingSphere()
        const r = mesh.geometry.boundingSphere.radius
        mesh.scale.setScalar(1.95 / r)

        const mat = mesh.material.clone()
        mat.metalness = 0
        mat.roughness = 1
        mat.envMapIntensity = 0
        // Sharpen the globe: anisotropic filtering keeps the 6K map crisp at the
        // hero's viewing angle instead of shimmering/graining as it rotates.
        if (mat.map) {
          mat.map.anisotropy = renderer.capabilities.getMaxAnisotropy()
          mat.map.generateMipmaps = true
          mat.map.minFilter = THREE.LinearMipmapLinearFilter
          mat.map.magFilter = THREE.LinearFilter
          mat.map.needsUpdate = true
        }

        const uniforms = {
          time: { value: 0 },
          noiseScale: { value: 12 },
          speedX: { value: 1.5 },
          speedY: { value: 2.0 },
          speedZ: { value: 2.5 },
          rimColor: { value: hexToVec3('#c1faff') },
          rimPower: { value: 2.4 },
          nightBlendTexture: { value: nightTex },
          nightLights: { value: isDark() ? 10 : 2.2 },
          terrainDepth: { value: 0.16 },
          terrainShade: { value: 0.7 },
          oceanGlint: { value: 0.28 },
          oceanDeep: { value: 0.1 },
          oceanFlow: { value: 1.1 },
          oceanFlowSpeed: { value: 0.8 },
          oceanFlowScale: { value: 2.1 },
          uSunDir: { value: (isDark() ? SUN_NIGHT : SUN_DAY).clone() },
        }

        mat.onBeforeCompile = (shader) => {
          shader.uniforms = Object.assign(shader.uniforms, uniforms)
          shader.vertexShader = 'varying vec2 vCustomUv;\n' + shader.vertexShader
          shader.vertexShader = shader.vertexShader.replace(
            /void main\s*\(\s*\)\s*\{/,
            'void main() {\n  vCustomUv = uv;'
          )
          shader.fragmentShader =
            `uniform float time; uniform float noiseScale; uniform float speedX; uniform float speedY; uniform float speedZ;
uniform vec3 rimColor; uniform float rimPower; uniform sampler2D nightBlendTexture; uniform float nightLights;
uniform float terrainDepth; uniform float terrainShade; uniform float oceanGlint; uniform float oceanDeep;
uniform float oceanFlow; uniform float oceanFlowSpeed; uniform float oceanFlowScale; uniform vec3 uSunDir;
varying vec2 vCustomUv;
${SNOISE}
` + shader.fragmentShader
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <dithering_fragment>',
            `#include <dithering_fragment>
vec3 normalizedNormal = normalize(vNormal);
vec3 viewDir = normalize(vViewPosition);
float rim = 1.0 - max(dot(viewDir, normalizedNormal), 0.0);
rim = pow(rim, rimPower); rim = pow(rim, 1.5); rim *= 0.7;
vec3 currentColor = gl_FragColor.rgb;
float blueDom = currentColor.b - max(currentColor.r, currentColor.g);
float waterMask = clamp(smoothstep(-0.005, 0.03, blueDom), 0.0, 1.0);
// Water: two wide, slow swells instead of per-pixel noise. This keeps the
// ocean alive without the grainy speckle the old noise fields produced.
float swellA = sin(vCustomUv.x * 26.0 + time * 0.35 + vCustomUv.y * 8.0);
float swellB = sin(vCustomUv.y * 19.0 - time * 0.27 + vCustomUv.x * 5.0);
float swell = (swellA + swellB) * 0.5;
gl_FragColor.rgb += waterMask * swell * 0.012 * oceanFlow;
gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.01, 0.06, 0.16), waterMask * oceanDeep);
vec3 finalColor = mix(gl_FragColor.rgb, rimColor, rim);
gl_FragColor = vec4(finalColor, 1.0);
vec3 surfPos = -vViewPosition;
float terrH = dot(texture2D(map, vCustomUv).rgb, vec3(0.299, 0.587, 0.114));
vec3 sigX = dFdx(surfPos), sigY = dFdy(surfPos);
vec3 vR1 = cross(sigY, normalizedNormal), vR2 = cross(normalizedNormal, sigX);
float fDet = dot(sigX, vR1);
vec3 vGrad = sign(fDet) * (dFdx(terrH) * vR1 + dFdy(terrH) * vR2);
vec3 bumpedNormal = normalize(abs(fDet) * normalizedNormal - terrainDepth * vGrad);
vec3 shadeNormal = mix(bumpedNormal, normalizedNormal, waterMask);
vec3 cityLights = texture2D(nightBlendTexture, vCustomUv).rgb * gl_FragColor.rgb * nightLights;
vec3 viewSunDir = normalize(uSunDir);
float ndl = dot(normalizedNormal, viewSunDir);
float dayAmt = smoothstep(-0.08, 0.42, ndl);
float relief = dot(shadeNormal, viewSunDir) - ndl;
gl_FragColor.rgb *= clamp(1.0 + relief * terrainShade * dayAmt, 0.6, 1.55);
float nightFactor  = smoothstep(0.22, -0.32, ndl);
float lightsFactor = smoothstep(0.34, -0.38, ndl);
gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.12, nightFactor);
gl_FragColor.rgb += cityLights * lightsFactor;
vec3 halfDir = normalize(viewSunDir + viewDir);
float ripple = sin(vCustomUv.x * 34.0 + time * 0.5) * sin(vCustomUv.y * 27.0 - time * 0.33);
float ndh = max(dot(normalizedNormal, halfDir) + ripple * 0.003, 0.0);
float glint = pow(ndh, 110.0);
gl_FragColor.rgb += glint * waterMask * dayAmt * oceanGlint * vec3(1.0, 0.97, 0.88);`
          )
        }

        mesh.material = mat
        planetMesh = mesh
        planetUniforms = uniforms
        planetGroup.add(mesh)
        // Fade the whole scene in only once the textured globe is on screen.
        // Before this, the glow and atmosphere alone read as a pale, empty disc.
        canvas.style.opacity = '1'
      })
      .catch((err) => {
        /* WebGL asset failure should never break the page */
        console.error('Planet load failed', err)
      })

    // Clouds: three translucent shells from the supplied cloud texture. The
    // layers drift at different speeds and fade out on the night side, so the
    // globe gains real surface texture without hiding the city lights.
    const cloudGroup = new THREE.Group()
    planetGroup.add(cloudGroup)
    const cloudLayers = []
    const cloudThemeUniforms = []
    const CLOUD_SPECS = [
      { height: 1.012, repeat: 1.0, opacity: 0.72, speed: 0.012, offset: 0.0 },
    ]

    new THREE.TextureLoader().load(PLANET_CLOUDS_PNG, (loadedTex) => {
      loadedTex.wrapS = loadedTex.wrapT = THREE.RepeatWrapping
      loadedTex.anisotropy = renderer.capabilities.getMaxAnisotropy()

      CLOUD_SPECS.forEach((spec) => {
        const tex = loadedTex.clone()
        tex.needsUpdate = true
        tex.encoding = THREE.sRGBEncoding
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping
        tex.repeat.set(spec.repeat, spec.repeat)

        const cloudSun = { value: (isDark() ? SUN_NIGHT : SUN_DAY).clone() }
        const mat = new THREE.MeshStandardMaterial({
          map: tex,
          transparent: true,
          opacity: spec.opacity,
          alphaTest: 0.07,
          depthWrite: false,
          roughness: 1,
          metalness: 0,
        })
        mat.onBeforeCompile = (shader) => {
          shader.uniforms.uSunDir = cloudSun
          shader.fragmentShader = 'uniform vec3 uSunDir;\n' + shader.fragmentShader
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <dithering_fragment>',
            `#include <dithering_fragment>
            float cloudSunAmount = smoothstep(-0.2, 0.42, dot(normalize(vNormal), normalize(uSunDir)));
            gl_FragColor.a *= mix(0.12, 1.0, cloudSunAmount);`
          )
        }

        const mesh = new THREE.Mesh(
          new THREE.SphereGeometry(1.95 * spec.height, 96, 96),
          mat
        )
        mesh.rotation.y = spec.offset
        mesh.renderOrder = 2
        cloudGroup.add(mesh)
        cloudLayers.push({ mesh, speed: spec.speed })
        cloudThemeUniforms.push(cloudSun)
      })
    })

    // Stars only belong to the night sky.
    const starGeo = new THREE.BufferGeometry()
    const STAR_COUNT = 900
    const starPos = new Float32Array(STAR_COUNT * 3)
    for (let i = 0; i < STAR_COUNT; i++) {
      const u = Math.random() * 2 - 1
      const th = Math.random() * Math.PI * 2
      const r = Math.sqrt(1 - u * u)
      starPos[i * 3] = r * Math.cos(th) * 90
      starPos[i * 3 + 1] = u * 90
      starPos[i * 3 + 2] = r * Math.sin(th) * 90
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3))
    const starMat = new THREE.PointsMaterial({
      color: 0xcfe0ff,
      size: 0.14,
      transparent: true,
      opacity: 0.85,
      sizeAttenuation: true,
      depthWrite: false,
    })
    const starPoints = new THREE.Points(starGeo, starMat)
    starPoints.visible = isDark()
    scene.add(starPoints)

    function applyTheme() {
      const dark = isDark()
      starPoints.visible = dark
      starMat.opacity = dark ? 0.85 : 0
      glowMat.uniforms.uIntensity.value = dark ? 2.1 : 0.9
      atmoUniforms.uSunDir.value.copy(dark ? SUN_NIGHT : SUN_DAY)
      atmoUniforms.uIntensity.value = dark ? 0.55 : 1.0
      for (const sun of cloudThemeUniforms) sun.value.copy(dark ? SUN_NIGHT : SUN_DAY)
      if (planetUniforms) {
        planetUniforms.uSunDir.value.copy(dark ? SUN_NIGHT : SUN_DAY)
        planetUniforms.nightLights.value = dark ? 10 : 2.2
      }
    }
    applyTheme()

    const obs = new MutationObserver(applyTheme)
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

    let last = performance.now()
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (planetUniforms) planetUniforms.time.value += dt
      // A slow breathing drift keeps the scene alive without ever turning India
      // out of view.
      planetGroup.rotation.y = INDIA_YAW + Math.sin(now * 0.00018) * 0.045
      for (const layer of cloudLayers) layer.mesh.rotation.y += dt * layer.speed
      starPoints.rotation.y += dt * 0.004
      renderer.render(scene, camera)
      frameId = requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)

    function onResize() {
      const w = window.innerWidth
      const h = canvas.clientHeight || window.innerHeight
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
    }
    window.addEventListener('resize', onResize)
    onResize()

    return () => {
      cancelAnimationFrame(frameId)
      obs.disconnect()
      window.removeEventListener('resize', onResize)
      if (planetMesh) planetMesh.geometry.dispose()
      renderer.dispose()
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: fixed ? 'fixed' : 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        display: 'block',
        zIndex: 0,
        pointerEvents: 'none',
        opacity: 0,
        transition: 'opacity 900ms ease',
      }}
    />
  )
}
