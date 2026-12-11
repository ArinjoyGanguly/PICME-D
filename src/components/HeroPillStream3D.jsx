import { useEffect, useRef } from 'react';
import * as THREE from 'three';

function createRng(seedInit = 314159) {
  let seed = seedInit >>> 0;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function clampVal(v, min, max) {
  return Math.min(max, Math.max(min, v));
}

/**
 * Low-key dark studio softbox environment so unhovered pills stay moody and dimensional,
 * while cursor-lit pills catch sharp editorial rim & specular highlights.
 */
function buildLowKeyStudioEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x020510);

  // Subtle narrow top rim strip
  const topStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 2.2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 1.45, 1.85), side: THREE.DoubleSide })
  );
  topStrip.position.set(-2, 8.5, 2.5);
  topStrip.lookAt(0, 0, 0);
  envScene.add(topStrip);

  // Royal-blue edge rim panel
  const rimStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.32, 0.72, 1.75), side: THREE.DoubleSide })
  );
  rimStrip.position.set(9, 2, -5);
  rimStrip.lookAt(0, 0, 0);
  envScene.add(rimStrip);

  const envTarget = pmrem.fromScene(envScene, 0.035);
  envScene.traverse((obj) => {
    if (obj.isMesh) {
      obj.geometry.dispose();
      obj.material.dispose();
    }
  });
  pmrem.dispose();
  return envTarget;
}

/**
 * High-detail procedural mineral grain & satin gelatin textures.
 */
function createDetailedPillTextures(disposables) {
  const size = 512;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  const rand = createRng(928371);
  const bImg = bCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  for (let i = 0; i < size * size; i += 1) {
    const n1 = rand();
    const n2 = rand();
    // Fine pressed pharmaceutical powder pores & micro-crystals
    const pore = n1 > 0.94 ? -36 : n1 < 0.06 ? 28 : (n2 - 0.5) * 32;
    const bVal = clampVal(Math.round(128 + pore), 0, 255);
    const rVal = clampVal(Math.round(178 + (n1 - 0.5) * 52), 110, 240);
    const idx = i * 4;

    bImg.data[idx] = bVal;
    bImg.data[idx + 1] = bVal;
    bImg.data[idx + 2] = bVal;
    bImg.data[idx + 3] = 255;

    rImg.data[idx] = rVal;
    rImg.data[idx + 1] = rVal;
    rImg.data[idx + 2] = rVal;
    rImg.data[idx + 3] = 255;
  }
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const tabletBump = new THREE.CanvasTexture(bumpCanvas);
  tabletBump.wrapS = tabletBump.wrapT = THREE.RepeatWrapping;
  tabletBump.repeat.set(2, 2);

  const tabletRough = new THREE.CanvasTexture(roughCanvas);
  tabletRough.wrapS = tabletRough.wrapT = THREE.RepeatWrapping;
  tabletRough.repeat.set(2, 2);

  // Satin gelatin capsule micro-roughness
  const cCanvas = document.createElement('canvas');
  cCanvas.width = 256;
  cCanvas.height = 256;
  const cCtx = cCanvas.getContext('2d');
  cCtx.fillStyle = '#383838';
  cCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6500; i += 1) {
    const v = 38 + Math.floor(rand() * 44);
    cCtx.fillStyle = `rgb(${v},${v},${v})`;
    cCtx.fillRect(rand() * 256, rand() * 256, 1.5, 1.5);
  }
  const capsuleRough = new THREE.CanvasTexture(cCanvas);
  capsuleRough.wrapS = capsuleRough.wrapT = THREE.RepeatWrapping;

  disposables.push(tabletBump, tabletRough, capsuleRough);
  return { tabletBump, tabletRough, capsuleRough };
}

/**
 * Watertight beveled round tablet with a genuinely sculpted 3D V-shaped score groove.
 */
function createScoredTabletGeometry(radius = 0.22, thickness = 0.088) {
  const geo = new THREE.SphereGeometry(1, 52, 32);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i += 1) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);

    const x = vx * radius;
    const z = vz * radius;

    // Chamfered flat disc profile using superellipsoid power curve
    const signY = vy >= 0 ? 1 : -1;
    const absY = Math.abs(vy);
    let y = signY * Math.pow(absY, 0.36) * thickness;

    // Crisp V-shaped pharmaceutical score groove on top face
    if (vy > 0.15) {
      const grooveHalfW = radius * 0.11;
      const distFromLine = Math.abs(x);
      if (distFromLine < grooveHalfW && Math.abs(z) < radius * 0.86) {
        const taper = 1 - clampVal(Math.abs(z) / (radius * 0.86), 0, 1);
        const depth = (1 - distFromLine / grooveHalfW) * (thickness * 0.36) * Math.pow(taper, 0.4);
        y -= depth;
      }
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Watertight oblong film-coated caplet with a sculpted center score waist.
 */
function createScoredCapletGeometry() {
  const geo = new THREE.CapsuleGeometry(0.125, 0.27, 20, 32);
  geo.scale(1.18, 1.0, 0.68);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);

    // Engraved score crease across front face
    if (z > 0.02) {
      const grooveHalf = 0.024;
      const d = Math.abs(y);
      if (d < grooveHalf && Math.abs(x) < 0.125) {
        const edgeFade = 1 - clampVal(Math.abs(x) / 0.125, 0, 1);
        z -= (1 - d / grooveHalf) * 0.022 * Math.pow(edgeFade, 0.35);
      }
    }
    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Upper & lower interlocking capsule shell geometries (two separate halves for two-tone rendering).
 */
function createCapsuleHalfGeometries(radius = 0.135, halfLen = 0.15) {
  const topGeo = new THREE.CapsuleGeometry(radius, halfLen, 16, 26);
  const topPos = topGeo.attributes.position;
  for (let i = 0; i < topPos.count; i += 1) {
    let y = topPos.getY(i);
    // Flatten bottom seam face slightly and shift up so seam sits at y = 0
    if (y < -halfLen * 0.5) {
      y = -halfLen * 0.5;
    }
    topPos.setY(i, y + halfLen * 0.5);
  }
  topGeo.computeVertexNormals();

  const botGeo = new THREE.CapsuleGeometry(radius * 0.94, halfLen, 16, 26);
  const botPos = botGeo.attributes.position;
  for (let i = 0; i < botPos.count; i += 1) {
    let y = botPos.getY(i);
    if (y > halfLen * 0.5) {
      y = halfLen * 0.5;
    }
    botPos.setY(i, y - halfLen * 0.5);
  }
  botGeo.computeVertexNormals();

  return { topGeo, botGeo };
}

/**
 * Evaluates a graceful diagonal S-curve ribbon from RIGHT DIAGONAL (+X, +Y) to LEFT (-X, -Y).
 */
function evalDiagonalRibbon(t, out) {
  // t in [0, 1]: flows smoothly from top-right (+7.6, +3.6) diagonally down-left (-7.6, -3.5)
  const u = t * 2 - 1; // -1 .. +1
  const x = -u * 7.6;
  const y = -u * 3.15 + Math.sin(u * Math.PI * 1.15) * 0.95;
  const z = -0.95 + Math.cos(u * Math.PI) * 0.45;
  out.set(x, y, z);
}

export function HeroPillStream3D() {
  const hostRef = useRef(null);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return undefined;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let disposed = false;
    let rafId = null;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.pointerEvents = 'none';
    container.appendChild(renderer.domElement);

    const envTarget = buildLowKeyStudioEnv(renderer);
    const scene = new THREE.Scene();
    scene.environment = envTarget.texture;
    scene.fog = new THREE.FogExp2(0x091633, 0.055);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 40);
    camera.position.set(0, 0, 8.2);
    renderer.setSize(width, height, false);

    // Low-key chiaroscuro base lighting (keeps unhovered stream moody in the background)
    scene.add(new THREE.HemisphereLight(0x88b2ff, 0x030816, 0.18));
    scene.add(new THREE.AmbientLight(0xc2d8ff, 0.08));

    // Subtle cool royal-blue directional rim so pill silhouettes stay sculpted even in shadow
    const backRim = new THREE.DirectionalLight(0x528bff, 1.35);
    backRim.position.set(5.5, 4.0, -4.5);
    scene.add(backRim);

    const subtleKey = new THREE.DirectionalLight(0xdce8ff, 0.55);
    subtleKey.position.set(-4.5, 5.5, 4.5);
    subtleKey.castShadow = true;
    subtleKey.shadow.mapSize.set(1024, 1024);
    subtleKey.shadow.camera.near = 1;
    subtleKey.shadow.camera.far = 22;
    subtleKey.shadow.camera.left = -8;
    subtleKey.shadow.camera.right = 8;
    subtleKey.shadow.camera.top = 5;
    subtleKey.shadow.camera.bottom = -5;
    subtleKey.shadow.bias = -0.0005;
    subtleKey.shadow.normalBias = 0.02;
    subtleKey.shadow.radius = 2.4;
    scene.add(subtleKey);

    // Interactive Cursor Lights — ignites pills wherever the user points (like Oryzo.ai!)
    const cursorKeyLight = new THREE.PointLight(0xeef5ff, 0, 4.6, 1.45);
    cursorKeyLight.position.set(0, 0, 1.6);
    cursorKeyLight.castShadow = true;
    cursorKeyLight.shadow.mapSize.set(512, 512);
    cursorKeyLight.shadow.bias = -0.0006;
    scene.add(cursorKeyLight);

    const cursorRoyalHalo = new THREE.PointLight(0x5d9bff, 0, 6.4, 1.35);
    cursorRoyalHalo.position.set(0, 0, 1.0);
    scene.add(cursorRoyalHalo);

    const disposables = [];
    const tex = createDetailedPillTextures(disposables);

    const tabletGeo = createScoredTabletGeometry(0.22, 0.086);
    const capletGeo = createScoredCapletGeometry();
    const { topGeo: capTopGeo, botGeo: capBotGeo } = createCapsuleHalfGeometries(0.132, 0.145);
    disposables.push(tabletGeo, capletGeo, capTopGeo, capBotGeo);

    const tabletMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.72,
      roughnessMap: tex.tabletRough,
      bumpMap: tex.tabletBump,
      bumpScale: 0.012,
      metalness: 0.04,
      clearcoat: 0.14,
      clearcoatRoughness: 0.55,
      envMapIntensity: 0.55,
    });

    const capletMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.36,
      roughnessMap: tex.capsuleRough,
      bumpMap: tex.tabletBump,
      bumpScale: 0.005,
      metalness: 0.08,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
      envMapIntensity: 0.75,
    });

    const capTopMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.24,
      roughnessMap: tex.capsuleRough,
      metalness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 0.85,
    });

    const capBotMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.3,
      roughnessMap: tex.capsuleRough,
      metalness: 0.06,
      clearcoat: 0.88,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.75,
    });
    disposables.push(tabletMat, capletMat, capTopMat, capBotMat);

    const TABLET_COUNT = 58;
    const CAPLET_COUNT = 42;
    const CAPSULE_COUNT = 48;

    const tabletInst = new THREE.InstancedMesh(tabletGeo, tabletMat, TABLET_COUNT);
    const capletInst = new THREE.InstancedMesh(capletGeo, capletMat, CAPLET_COUNT);
    const capTopInst = new THREE.InstancedMesh(capTopGeo, capTopMat, CAPSULE_COUNT);
    const capBotInst = new THREE.InstancedMesh(capBotGeo, capBotMat, CAPSULE_COUNT);

    [tabletInst, capletInst, capTopInst, capBotInst].forEach((inst) => {
      inst.castShadow = true;
      inst.receiveShadow = true;
      inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      scene.add(inst);
    });

    const rand = createRng(408219);
    const items = [];

    // Restrained, mature editorial palette (dark cobalt, obsidian, smoked slate, moonlit clinical pearl)
    const tabletPalette = [0x1b3b8c, 0x15223d, 0x26489c, 0x5c729e, 0x8d9ec2];
    const capletPalette = [0x162b63, 0x10182e, 0x2952b8, 0x6f83ad];
    const capsulePairs = [
      [0x1942ad, 0x8ea1c7], // Deep Cobalt & Clinical Pearl
      [0x0f1933, 0x546e9e], // Obsidian Navy & Smoked Slate
      [0x2456cf, 0x111c38], // Royal Sapphire & Midnight
      [0x2a4580, 0x9aa9c9], // Steel Blue & Soft Titanium
    ];

    const addGroupItems = (kind, count, instIndexStart = 0) => {
      for (let i = 0; i < count; i += 1) {
        // Dense organic ribbon distribution (tight core, softly feathered edges)
        const r1 = (rand() + rand() - 1) * 1.15;
        const r2 = (rand() + rand() - 1) * 0.95;
        const r3 = (rand() - 0.5) * 2.2;

        const baseColor = new THREE.Color();
        const secColor = new THREE.Color();
        if (kind === 'tablet') {
          baseColor.setHex(tabletPalette[Math.floor(rand() * tabletPalette.length)]);
        } else if (kind === 'caplet') {
          baseColor.setHex(capletPalette[Math.floor(rand() * capletPalette.length)]);
        } else {
          const pair = capsulePairs[Math.floor(rand() * capsulePairs.length)];
          baseColor.setHex(pair[0]);
          secColor.setHex(pair[1]);
        }

        const scale = 0.68 + rand() * 0.56;
        items.push({
          kind,
          index: instIndexStart + i,
          tOffset: rand(),
          speedMul: 0.85 + rand() * 0.3,
          offset: new THREE.Vector3(r1 * 0.65, r2 * 0.92, r3),
          scale,
          rotBase: new THREE.Euler(rand() * 6.28, rand() * 6.28, rand() * 6.28),
          rotVel: new THREE.Vector3(
            (rand() - 0.5) * 0.24,
            (rand() - 0.5) * 0.28,
            (rand() - 0.5) * 0.2
          ),
          scatterPos: new THREE.Vector3(),
          scatterVel: new THREE.Vector3(),
          scatterRot: new THREE.Vector3(),
          scatterRotVel: new THREE.Vector3(),
          baseColor,
          secColor,
          litMix: 0,
        });
      }
    };

    addGroupItems('tablet', TABLET_COUNT);
    addGroupItems('caplet', CAPLET_COUNT);
    addGroupItems('capsule', CAPSULE_COUNT);

    // Assign initial instance colors
    items.forEach((it) => {
      if (it.kind === 'tablet') tabletInst.setColorAt(it.index, it.baseColor);
      else if (it.kind === 'caplet') capletInst.setColorAt(it.index, it.baseColor);
      else {
        capTopInst.setColorAt(it.index, it.baseColor);
        capBotInst.setColorAt(it.index, it.secColor);
      }
    });
    if (tabletInst.instanceColor) tabletInst.instanceColor.needsUpdate = true;
    if (capletInst.instanceColor) capletInst.instanceColor.needsUpdate = true;
    if (capTopInst.instanceColor) capTopInst.instanceColor.needsUpdate = true;
    if (capBotInst.instanceColor) capBotInst.instanceColor.needsUpdate = true;

    const pointer = {
      active: false,
      ndcX: 0,
      ndcY: 0,
      worldX: 0,
      worldY: 0,
      prevWorldX: 0,
      prevWorldY: 0,
      smoothWorldX: 0,
      smoothWorldY: 0,
      intensity: 0,
      lastMove: -1e9,
    };

    const raycaster = new THREE.Raycaster();
    const ndcVec = new THREE.Vector2();
    const hitPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0.7);
    const hitPoint = new THREE.Vector3();

    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom;

      if (!inside) {
        pointer.active = false;
        return;
      }

      pointer.ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.ndcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      ndcVec.set(pointer.ndcX, pointer.ndcY);
      raycaster.setFromCamera(ndcVec, camera);
      if (raycaster.ray.intersectPlane(hitPlane, hitPoint)) {
        pointer.prevWorldX = pointer.worldX;
        pointer.prevWorldY = pointer.worldY;
        pointer.worldX = hitPoint.x;
        pointer.worldY = hitPoint.y;
        if (!pointer.active) {
          pointer.smoothWorldX = hitPoint.x;
          pointer.smoothWorldY = hitPoint.y;
          pointer.prevWorldX = hitPoint.x;
          pointer.prevWorldY = hitPoint.y;
        }
        pointer.active = true;
        pointer.lastMove = performance.now();
      }
    };

    const onPointerLeave = () => {
      pointer.active = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave);

    const onResize = () => {
      if (disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    let isVisible = true;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isVisible = entry.isIntersecting;
          if (isVisible && !reducedMotion && !rafId) {
            lastTime = performance.now();
            rafId = requestAnimationFrame(renderFrame);
          }
        });
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    const dummy = new THREE.Object3D();
    const basePos = new THREE.Vector3();
    const curPos = new THREE.Vector3();
    const tmpColor = new THREE.Color();
    const litTarget = new THREE.Color(0xdbeafe);

    let elapsed = 0;
    let lastTime = performance.now();

    const updateStream = (t, dt) => {
      const nowMs = performance.now();
      const targetIntensity = pointer.active && nowMs - pointer.lastMove < 1600 ? 1 : 0;
      pointer.intensity += (targetIntensity - pointer.intensity) * clampVal(dt * 5.5, 0, 1);

      pointer.smoothWorldX += (pointer.worldX - pointer.smoothWorldX) * clampVal(dt * 12, 0, 1);
      pointer.smoothWorldY += (pointer.worldY - pointer.smoothWorldY) * clampVal(dt * 12, 0, 1);

      // Cursor speed amplifies scatter impulse cleanly when sweeping fast
      const cursorMove = Math.hypot(
        pointer.worldX - pointer.prevWorldX,
        pointer.worldY - pointer.prevWorldY
      );
      pointer.prevWorldX = pointer.worldX;
      pointer.prevWorldY = pointer.worldY;
      const moveBoost = 1 + clampVal(cursorMove * 2.8, 0, 2.2);

      // Update interactive cursor lights
      cursorKeyLight.position.set(pointer.smoothWorldX, pointer.smoothWorldY, 1.55);
      cursorKeyLight.intensity = pointer.intensity * 19.5;
      cursorRoyalHalo.position.set(pointer.smoothWorldX, pointer.smoothWorldY, 0.9);
      cursorRoyalHalo.intensity = pointer.intensity * 11.5;

      const scatterRadius = 2.05;
      const lightRadius = 2.55;
      let anyColorDirty = false;

      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        let itemColorDirty = false;

        // Continuous diagonal stream from right-diagonal (t=0) to left (t=1)
        const streamT = (it.tOffset + t * 0.026 * it.speedMul) % 1;
        evalDiagonalRibbon(streamT, basePos);

        // Soft edge fade scale at stream entry/exit so wrapping is seamless
        const edgeFade = Math.min(clampVal(streamT / 0.08, 0, 1), clampVal((1 - streamT) / 0.08, 0, 1));

        basePos.add(it.offset);
        // Gentle organic floating undulation
        basePos.y += Math.sin(t * 0.8 + it.tOffset * 12.0) * 0.08;
        basePos.z += Math.cos(t * 0.65 + it.tOffset * 9.0) * 0.08;

        // Interactive Oryzo-style repulsion & scatter around cursor
        if (pointer.intensity > 0.03) {
          curPos.copy(basePos).add(it.scatterPos);
          const dx = curPos.x - pointer.smoothWorldX;
          const dy = curPos.y - pointer.smoothWorldY;
          const dist = Math.hypot(dx, dy);

          if (dist < scatterRadius && dist > 0.001) {
            const falloff = 1 - dist / scatterRadius;
            const force = falloff * falloff * 24.0 * dt * pointer.intensity * moveBoost;
            const nx = dx / dist;
            const ny = dy / dist;

            it.scatterVel.x += nx * force;
            it.scatterVel.y += ny * force;
            it.scatterVel.z += (it.offset.z >= 0 ? 0.55 : -0.35) * force;

            // Impart realistic angular spin when scattered
            it.scatterRotVel.x += ny * force * 1.4;
            it.scatterRotVel.y -= nx * force * 1.4;
            it.scatterRotVel.z += (nx - ny) * force * 0.9;
          }

          // Subtle luminance lift directly under cursor spotlight
          const targetLit = dist < lightRadius ? Math.pow(1 - dist / lightRadius, 1.4) * pointer.intensity : 0;
          if (Math.abs(targetLit - it.litMix) > 0.005) {
            it.litMix += (targetLit - it.litMix) * clampVal(dt * 10, 0, 1);
            itemColorDirty = true;
            anyColorDirty = true;
          }
        } else if (it.litMix > 0.005) {
          it.litMix *= Math.exp(-dt * 4.5);
          if (it.litMix < 0.005) it.litMix = 0;
          itemColorDirty = true;
          anyColorDirty = true;
        }

        // Spring-damper restores scattered pills gracefully back into the flowing stream
        const springK = 6.2;
        const damp = Math.exp(-dt * 4.2);
        it.scatterVel.x = (it.scatterVel.x - it.scatterPos.x * springK * dt) * damp;
        it.scatterVel.y = (it.scatterVel.y - it.scatterPos.y * springK * dt) * damp;
        it.scatterVel.z = (it.scatterVel.z - it.scatterPos.z * springK * dt) * damp;
        it.scatterPos.addScaledVector(it.scatterVel, dt);

        it.scatterRotVel.multiplyScalar(Math.exp(-dt * 2.8));
        it.scatterRot.addScaledVector(it.scatterRotVel, dt);

        dummy.position.copy(basePos).add(it.scatterPos);
        dummy.rotation.set(
          it.rotBase.x + it.rotVel.x * t + it.scatterRot.x,
          it.rotBase.y + it.rotVel.y * t + it.scatterRot.y,
          it.rotBase.z + it.rotVel.z * t + it.scatterRot.z
        );
        dummy.scale.setScalar(it.scale * edgeFade);
        dummy.updateMatrix();

        if (it.kind === 'tablet') {
          tabletInst.setMatrixAt(it.index, dummy.matrix);
          if (itemColorDirty) {
            tmpColor.copy(it.baseColor).lerp(litTarget, it.litMix * 0.42);
            tabletInst.setColorAt(it.index, tmpColor);
          }
        } else if (it.kind === 'caplet') {
          capletInst.setMatrixAt(it.index, dummy.matrix);
          if (itemColorDirty) {
            tmpColor.copy(it.baseColor).lerp(litTarget, it.litMix * 0.42);
            capletInst.setColorAt(it.index, tmpColor);
          }
        } else {
          capTopInst.setMatrixAt(it.index, dummy.matrix);
          capBotInst.setMatrixAt(it.index, dummy.matrix);
          if (itemColorDirty) {
            tmpColor.copy(it.baseColor).lerp(litTarget, it.litMix * 0.35);
            capTopInst.setColorAt(it.index, tmpColor);
            tmpColor.copy(it.secColor).lerp(litTarget, it.litMix * 0.42);
            capBotInst.setColorAt(it.index, tmpColor);
          }
        }
      }

      tabletInst.instanceMatrix.needsUpdate = true;
      capletInst.instanceMatrix.needsUpdate = true;
      capTopInst.instanceMatrix.needsUpdate = true;
      capBotInst.instanceMatrix.needsUpdate = true;

      if (anyColorDirty) {
        if (tabletInst.instanceColor) tabletInst.instanceColor.needsUpdate = true;
        if (capletInst.instanceColor) capletInst.instanceColor.needsUpdate = true;
        if (capTopInst.instanceColor) capTopInst.instanceColor.needsUpdate = true;
        if (capBotInst.instanceColor) capBotInst.instanceColor.needsUpdate = true;
      }

      // Very subtle camera parallax
      camera.position.x = pointer.smoothWorldX * 0.035 * pointer.intensity;
      camera.position.y = pointer.smoothWorldY * 0.035 * pointer.intensity;
      camera.lookAt(0, 0, -0.8);
    };

    const renderFrame = (now) => {
      if (disposed) return;
      if (!isVisible && !reducedMotion) {
        rafId = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;
      elapsed += dt;

      updateStream(elapsed, dt);
      renderer.render(scene, camera);

      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    if (reducedMotion) {
      updateStream(4.0, 0.016);
      renderer.render(scene, camera);
    } else {
      rafId = requestAnimationFrame(renderFrame);
    }

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      disposables.forEach((d) => d.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={hostRef} className="hero-bottle-burst-canvas" aria-hidden="true" />;
}
