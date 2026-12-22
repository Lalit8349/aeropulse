import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { WeatherConditionIcon } from '../data/weatherData';
import { WeatherIllustration3D } from './WeatherIllustration3D';

interface WeatherScene3DProps {
  icon: WeatherConditionIcon;
  tiltRef?: React.MutableRefObject<{ x: number; y: number }>;
  className?: string;
}

const isSoftwareGlCheck = (): boolean => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
};

function createGlowTexture(innerRgba: string, midRgba: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerRgba);
  grad.addColorStop(0.45, midRgba);
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(8, 30, 56, 0.48)');
  grad.addColorStop(0.5, 'rgba(12, 42, 74, 0.22)');
  grad.addColorStop(1, 'rgba(12, 42, 74, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildClayCloud(
  material: THREE.Material,
  shadowMaterial?: THREE.Material,
): THREE.Group {
  const group = new THREE.Group();
  const puffs: { pos: [number, number, number]; r: number; scale?: [number, number, number]; mat?: THREE.Material }[] = [
    // Primary central dome
    { pos: [-0.28, 0.22, 0.05], r: 0.72, scale: [1.06, 0.96, 0.9] },
    // Left puffy shoulder
    { pos: [-1.02, -0.14, 0.14], r: 0.56, scale: [1.08, 0.9, 0.88] },
    // Right rounded lobe
    { pos: [0.68, -0.18, 0.16], r: 0.54, scale: [1.14, 0.88, 0.86] },
    // Upper-right bridging puff
    { pos: [0.3, 0.18, -0.08], r: 0.46, scale: [1.0, 0.92, 0.84], mat: shadowMaterial },
    // Thick soft underside pillows so base reads full & sculpted in 3D
    { pos: [-0.52, -0.34, 0.22], r: 0.48, scale: [1.32, 0.64, 0.92] },
    { pos: [0.16, -0.35, 0.22], r: 0.46, scale: [1.32, 0.64, 0.9] },
    // Rear depth lobes for real wrap-around 3D silhouette
    { pos: [-0.62, 0.02, -0.34], r: 0.54, scale: [1.05, 0.88, 0.86], mat: shadowMaterial },
    { pos: [0.22, -0.08, -0.34], r: 0.5, scale: [1.06, 0.86, 0.84], mat: shadowMaterial },
  ];

  puffs.forEach((puff) => {
    const geo = new THREE.SphereGeometry(puff.r, 40, 32);
    const mesh = new THREE.Mesh(geo, puff.mat ?? material);
    mesh.position.set(...puff.pos);
    if (puff.scale) mesh.scale.set(...puff.scale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  });

  return group;
}

function buildRaindropGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 18;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0 = bottom round tip, 1 = sharp top
    const y = (t - 0.35) * 0.42;
    const r = Math.sin(t * Math.PI) * Math.pow(1 - t, 0.52) * 0.135;
    pts.push(new THREE.Vector2(Math.max(0.002, r), y));
  }
  const geo = new THREE.LatheGeometry(pts, 24);
  geo.computeVertexNormals();
  return geo;
}

function buildCrescentMoon(): THREE.Group {
  const group = new THREE.Group();
  const outerR = 1.02;
  const innerR = 0.86;
  const offset = 0.44;

  const shape = new THREE.Shape();
  const startAngle = Math.acos(
    THREE.MathUtils.clamp((outerR * outerR + offset * offset - innerR * innerR) / (2 * outerR * offset), -1, 1),
  );
  shape.absarc(0, 0, outerR, startAngle, Math.PI * 2 - startAngle, false);

  const ix = Math.cos(startAngle) * outerR - offset;
  const iy = Math.sin(startAngle) * outerR;
  const innerStart = Math.atan2(iy, ix);
  shape.absarc(offset, 0, innerR, -innerStart, innerStart, true);

  const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.38,
    bevelEnabled: true,
    bevelThickness: 0.22,
    bevelSize: 0.18,
    bevelSegments: 10,
    curveSegments: 48,
  });
  extrudeGeo.center();

  const moonMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#F8ECC4'),
    emissive: new THREE.Color('#C8A95A'),
    emissiveIntensity: 0.18,
    roughness: 0.48,
    metalness: 0.04,
    clearcoat: 0.28,
    clearcoatRoughness: 0.45,
  });

  const moonMesh = new THREE.Mesh(extrudeGeo, moonMat);
  moonMesh.rotation.set(0.1, -0.25, 0.38);
  moonMesh.castShadow = true;
  moonMesh.receiveShadow = true;
  group.add(moonMesh);

  // Subtle sculpted matte craters for tactile realism
  const craterMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#E0D19E'),
    roughness: 0.78,
    metalness: 0,
  });
  const craters: { pos: [number, number, number]; r: number }[] = [
    { pos: [-0.46, 0.22, 0.34], r: 0.12 },
    { pos: [-0.58, -0.28, 0.31], r: 0.08 },
    { pos: [-0.26, -0.56, 0.28], r: 0.065 },
  ];
  craters.forEach((c) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(c.r, 18, 14), craterMat);
    mesh.scale.set(1, 1, 0.28);
    mesh.position.set(...c.pos);
    group.add(mesh);
  });

  return group;
}

function buildStarMesh(size: number, mat: THREE.Material): THREE.Mesh {
  const shape = new THREE.Shape();
  const points = 4;
  for (let i = 0; i < points * 2; i++) {
    const angle = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? size : size * 0.36;
    const x = Math.cos(angle) * rad;
    const y = Math.sin(angle) * rad;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: size * 0.16,
    bevelEnabled: true,
    bevelThickness: size * 0.08,
    bevelSize: size * 0.06,
    bevelSegments: 3,
  });
  geo.center();
  return new THREE.Mesh(geo, mat);
}

/**
 * Real-time Three.js WebGL 3D weather sculpture with studio PBR shading,
 * RoomEnvironment reflections, soft cast shadows, contact shadow grounding,
 * and smooth pointer-reactive damping. Transparent background blends seamlessly
 * inside the 3D liquid glass box.
 */
export function WeatherScene3D({
  icon,
  tiltRef,
  className = 'w-56 h-44',
}: WeatherScene3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const iconRef = useRef<WeatherConditionIcon>(icon);
  const [webglFailed, setWebglFailed] = useState(false);

  // Store callback-free condition updates in ref
  useEffect(() => {
    iconRef.current = icon;
  }, [icon]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = isSoftwareGlCheck();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const rect = container.getBoundingClientRect();
    const initW = Math.max(180, Math.floor(rect.width || 224));
    const initH = Math.max(140, Math.floor(rect.height || 176));
    renderer.setSize(initW, initH);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, initW / initH, 0.1, 30);
    camera.position.set(0, 0.15, 6.2);

    // Studio environment map for rich specular reflections on sun, clouds & crystal raindrops
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    // Balanced 3-point warm/cool studio lighting rig with soft cast shadows
    const hemiLight = new THREE.HemisphereLight('#F2FAFF', '#4C82B2', 1.25);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF6E3', 2.6);
    keyLight.position.set(4.2, 5.4, 4.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 16;
    keyLight.shadow.camera.left = -3.2;
    keyLight.shadow.camera.right = 3.2;
    keyLight.shadow.camera.top = 3.2;
    keyLight.shadow.camera.bottom = -3.2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    keyLight.shadow.radius = 4;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#D6F0FF', 1.45);
    rimLight.position.set(-4.0, 2.4, -3.2);
    scene.add(rimLight);

    const bottomFill = new THREE.DirectionalLight('#7EBCEB', 0.72);
    bottomFill.position.set(-0.5, -4.2, 2.8);
    scene.add(bottomFill);

    // Grounded soft contact shadow plane beneath the floating weather sculpture
    const shadowTex = createContactShadowTexture();
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 1.35),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.78,
      }),
    );
    shadowPlane.position.set(-0.18, -1.22, -0.08);
    shadowPlane.rotation.x = -Math.PI / 2.2;
    scene.add(shadowPlane);

    // Shared procedural PBR materials with realistic tactile clay/glass roughness contrast
    const cloudMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#F5FAFF'),
      roughness: 0.62,
      metalness: 0.0,
      sheen: 0.55,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color('#FFFFFF'),
      clearcoat: 0.16,
      clearcoatRoughness: 0.55,
    });

    const cloudShadeMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#CBE2F7'),
      roughness: 0.72,
      metalness: 0.0,
      sheen: 0.3,
      sheenColor: new THREE.Color('#E8F5FF'),
    });

    const stormCloudMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#B4CAE0'),
      roughness: 0.66,
      metalness: 0.02,
      sheen: 0.35,
      sheenColor: new THREE.Color('#D8ECFF'),
    });

    const stormCloudShadeMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#7F9CB9'),
      roughness: 0.74,
      metalness: 0.02,
    });

    const sunMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#FFB81C'),
      emissive: new THREE.Color('#FF8C00'),
      emissiveIntensity: 0.45,
      roughness: 0.24,
      metalness: 0.06,
      clearcoat: 0.55,
      clearcoatRoughness: 0.28,
    });

    const rainDropMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#9FE2FF'),
      emissive: new THREE.Color('#3FA9F5'),
      emissiveIntensity: 0.18,
      roughness: 0.06,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.92,
      ior: 1.45,
    });

    const starMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#FFF4C8'),
      emissive: new THREE.Color('#FFE082'),
      emissiveIntensity: 0.45,
      roughness: 0.24,
      metalness: 0.25,
      clearcoat: 0.6,
    });

    const sunGlowTex = createGlowTexture('rgba(255, 196, 62, 0.9)', 'rgba(255, 148, 28, 0.32)');
    const moonGlowTex = createGlowTexture('rgba(210, 228, 255, 0.52)', 'rgba(130, 168, 240, 0.16)');

    // Root container for pointer-reactive smooth 3D rotation
    const stage = new THREE.Group();
    scene.add(stage);

    // 1. PARTLY CLOUDY GROUP (signature silhouette matching user reference)
    const partlyGroup = new THREE.Group();
    const pcSun = new THREE.Mesh(new THREE.SphereGeometry(0.92, 48, 40), sunMat);
    pcSun.position.set(0.84, 0.44, -0.58);
    pcSun.castShadow = true;
    const pcSunGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sunGlowTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    pcSunGlow.position.copy(pcSun.position);
    pcSunGlow.scale.set(3.2, 3.2, 1);
    const pcCloud = buildClayCloud(cloudMat, cloudShadeMat);
    pcCloud.position.set(-0.2, -0.14, 0.28);
    pcCloud.scale.setScalar(1.16);
    partlyGroup.add(pcSunGlow, pcSun, pcCloud);
    stage.add(partlyGroup);

    // 2. SUNNY GROUP
    const sunnyGroup = new THREE.Group();
    const mainSun = new THREE.Mesh(new THREE.SphereGeometry(1.02, 56, 48), sunMat);
    mainSun.castShadow = true;
    const mainSunGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: sunGlowTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    mainSunGlow.scale.set(4.1, 4.1, 1);
    // Subtle orbiting 3D solar halo beads
    const sunBeads = new THREE.Group();
    const beadGeo = new THREE.CapsuleGeometry(0.065, 0.16, 8, 16);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const bead = new THREE.Mesh(beadGeo, sunMat);
      bead.position.set(Math.cos(a) * 1.48, Math.sin(a) * 1.48, 0);
      bead.rotation.z = a + Math.PI / 2;
      bead.castShadow = false;
      sunBeads.add(bead);
    }
    sunnyGroup.add(mainSunGlow, mainSun, sunBeads);
    stage.add(sunnyGroup);

    // 3. CLOUDY GROUP
    const cloudyGroup = new THREE.Group();
    const backCloud = buildClayCloud(cloudShadeMat, stormCloudShadeMat);
    backCloud.scale.setScalar(0.84);
    backCloud.position.set(0.65, 0.42, -0.58);
    const frontCloud = buildClayCloud(cloudMat, cloudShadeMat);
    frontCloud.scale.setScalar(1.1);
    frontCloud.position.set(-0.2, -0.16, 0.2);
    cloudyGroup.add(backCloud, frontCloud);
    stage.add(cloudyGroup);

    // 4. RAINY GROUP
    const rainyGroup = new THREE.Group();
    const stormCloud = buildClayCloud(stormCloudMat, stormCloudShadeMat);
    stormCloud.scale.setScalar(1.06);
    stormCloud.position.set(0.06, 0.36, 0.08);
    rainyGroup.add(stormCloud);

    const dropGeo = buildRaindropGeometry();
    const rainDrops: { mesh: THREE.Mesh; baseX: number; z: number; phase: number; speed: number }[] = [];
    for (let i = 0; i < 9; i++) {
      const mesh = new THREE.Mesh(dropGeo, rainDropMat);
      mesh.castShadow = true;
      const baseX = -0.95 + (i % 5) * 0.46 + (i >= 5 ? 0.22 : 0);
      const z = -0.15 + (i % 3) * 0.22;
      const phase = (i / 9) * 1.5;
      const speed = 1.35 + (i % 3) * 0.22;
      mesh.position.set(baseX, -0.4, z);
      mesh.rotation.z = -0.14;
      rainyGroup.add(mesh);
      rainDrops.push({ mesh, baseX, z, phase, speed });
    }
    stage.add(rainyGroup);

    // 5. CLEAR NIGHT GROUP
    const nightGroup = new THREE.Group();
    const moon = buildCrescentMoon();
    moon.position.set(-0.18, 0.08, 0);
    const moonGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: moonGlowTex,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    moonGlow.position.set(-0.18, 0.08, -0.3);
    moonGlow.scale.set(3.6, 3.6, 1);

    const starsData = [
      { pos: [1.05, 0.72, 0.15] as [number, number, number], size: 0.24, phase: 0.2 },
      { pos: [1.32, 0.08, -0.1] as [number, number, number], size: 0.15, phase: 1.7 },
      { pos: [-1.18, 0.66, -0.15] as [number, number, number], size: 0.16, phase: 3.1 },
      { pos: [0.68, -0.58, 0.25] as [number, number, number], size: 0.12, phase: 4.5 },
    ];
    const starMeshes = starsData.map((s) => {
      const m = buildStarMesh(s.size, starMat);
      m.position.set(...s.pos);
      nightGroup.add(m);
      return { mesh: m, phase: s.phase, basePos: s.pos };
    });
    nightGroup.add(moonGlow, moon);
    stage.add(nightGroup);

    const groups: Record<WeatherConditionIcon, THREE.Group> = {
      'partly-cloudy': partlyGroup,
      sunny: sunnyGroup,
      cloudy: cloudyGroup,
      rainy: rainyGroup,
      'clear-night': nightGroup,
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let currentRotX = 0;
    let currentRotY = 0;

    // Resize observer keeps crisp aspect ratio inside responsive glass card
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || disposed) return;
      const w = Math.max(120, Math.floor(entry.contentRect.width));
      const h = Math.max(100, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const renderTick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      if (!prefersReduced) elapsed += dt;

      const activeIcon = iconRef.current;
      (Object.keys(groups) as WeatherConditionIcon[]).forEach((k) => {
        groups[k].visible = k === activeIcon;
      });

      // Smooth pointer-driven 3D stage tilt + subtle ambient breathing
      const targetTiltX = (tiltRef?.current.y ?? 0) * 0.24;
      const targetTiltY = (tiltRef?.current.x ?? 0) * 0.32;
      const ambientY = prefersReduced ? 0 : Math.sin(elapsed * 0.7) * 0.08;
      const ambientX = prefersReduced ? 0 : Math.cos(elapsed * 0.55) * 0.04;

      currentRotX = THREE.MathUtils.damp(currentRotX, targetTiltX + ambientX, 6, dt);
      currentRotY = THREE.MathUtils.damp(currentRotY, targetTiltY + ambientY, 6, dt);
      stage.rotation.set(currentRotX, currentRotY, 0);

      // Condition-specific silky-smooth 3D motion
      if (activeIcon === 'partly-cloudy') {
        pcCloud.position.y = -0.1 + Math.sin(elapsed * 1.1) * 0.075;
        pcCloud.position.x = -0.1 + Math.cos(elapsed * 0.6) * 0.06;
        pcSun.position.y = 0.52 + Math.sin(elapsed * 1.3 + 0.8) * 0.055;
        pcSunGlow.position.copy(pcSun.position);
        const pulse = 2.85 + Math.sin(elapsed * 1.8) * 0.2;
        pcSunGlow.scale.set(pulse, pulse, 1);
      } else if (activeIcon === 'sunny') {
        mainSun.rotation.y = elapsed * 0.25;
        sunBeads.rotation.z = elapsed * 0.28;
        mainSun.position.y = Math.sin(elapsed * 1.1) * 0.07;
        mainSunGlow.position.y = mainSun.position.y;
        const pulse = 4.0 + Math.sin(elapsed * 1.6) * 0.28;
        mainSunGlow.scale.set(pulse, pulse, 1);
      } else if (activeIcon === 'cloudy') {
        frontCloud.position.x = -0.2 + Math.sin(elapsed * 0.65) * 0.12;
        frontCloud.position.y = -0.16 + Math.cos(elapsed * 1.0) * 0.055;
        backCloud.position.x = 0.65 - Math.sin(elapsed * 0.5) * 0.1;
        backCloud.position.y = 0.42 + Math.sin(elapsed * 0.85) * 0.04;
      } else if (activeIcon === 'rainy') {
        stormCloud.position.y = 0.36 + Math.sin(elapsed * 1.1) * 0.055;
        rainDrops.forEach((d) => {
          const cycle = ((elapsed * d.speed + d.phase) % 1.45) / 1.45;
          d.mesh.position.y = -0.1 - cycle * 1.45;
          d.mesh.position.x = d.baseX - cycle * 0.22;
          d.mesh.position.z = d.z;
          const s = cycle < 0.12 ? cycle / 0.12 : cycle > 0.82 ? (1 - cycle) / 0.18 : 1;
          d.mesh.scale.setScalar(Math.max(0.01, s));
        });
      } else if (activeIcon === 'clear-night') {
        moon.position.y = 0.08 + Math.sin(elapsed * 0.9) * 0.08;
        moon.rotation.z = Math.sin(elapsed * 0.45) * 0.06;
        moonGlow.position.y = moon.position.y;
        starMeshes.forEach((st) => {
          const tw = 0.72 + Math.sin(elapsed * 2.1 + st.phase) * 0.32;
          st.mesh.scale.setScalar(tw);
          st.mesh.rotation.z = Math.sin(elapsed * 0.8 + st.phase) * 0.16;
          st.mesh.position.y = st.basePos[1] + Math.sin(elapsed * 1.2 + st.phase) * 0.05;
        });
      }

      // Dynamic contact shadow scaling slightly as clouds bob up/down
      const shadowScale = 1 - Math.sin(elapsed * 1.1) * 0.05;
      shadowPlane.scale.set(shadowScale, shadowScale, 1);

      renderer.render(scene, camera);

      if (prefersReduced) return;
      if (isSoftwareGl) afterDraw(renderTick);
      else frameId = window.requestAnimationFrame(renderTick);
    };

    renderTick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      envTarget.dispose();
      shadowTex.dispose();
      sunGlowTex.dispose();
      moonGlowTex.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [tiltRef]);

  if (webglFailed) {
    return <WeatherIllustration3D icon={icon} className={className} />;
  }

  return (
    <div
      ref={mountRef}
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    />
  );
}
