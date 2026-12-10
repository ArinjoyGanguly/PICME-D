import { useEffect, useRef } from 'react';
import * as THREE from 'three';

function createRng(seedInit = 741852) {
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
 * Custom dark-studio softbox environment for crisp editorial specular strips
 * and deep chiaroscuro shadow sides (avoids bright white washout).
 */
function buildCinemaStudioEnv(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x020612);

  // Overhead softbox strip (creates sleek curved highlights on capsules)
  const mainStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 4.2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 2.75, 3.1), side: THREE.DoubleSide })
  );
  mainStrip.position.set(-4, 7.5, 5.5);
  mainStrip.lookAt(0, 0, 0);
  envScene.add(mainStrip);

  // Royal-blue rim panel from right-rear
  const rimPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.65, 1.35, 3.2), side: THREE.DoubleSide })
  );
  rimPanel.position.set(9, 2.5, -5);
  rimPanel.lookAt(0, 0, 0);
  envScene.add(rimPanel);

  // Subtle warm-amber kicker on lower-left for glass/metallic separation
  const warmKicker = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 5),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.4, 1.05, 0.72), side: THREE.DoubleSide })
  );
  warmKicker.position.set(-8, -5.5, 2);
  warmKicker.lookAt(0, 0, 0);
  envScene.add(warmKicker);

  const envTarget = pmrem.fromScene(envScene, 0.025);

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
 * Procedural pressed-powder tablet textures (mineral grain bump + matte roughness + engraved imprint).
 */
function createTabletTextures(disposables) {
  const size = 256;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  const rand = createRng(99331);
  const bImg = bCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);

  for (let i = 0; i < size * size; i += 1) {
    const n = rand();
    const bumpVal = Math.round(116 + (n - 0.5) * 44);
    const roughVal = Math.round(168 + (n - 0.5) * 48);
    const idx = i * 4;
    bImg.data[idx] = bumpVal;
    bImg.data[idx + 1] = bumpVal;
    bImg.data[idx + 2] = bumpVal;
    bImg.data[idx + 3] = 255;

    rImg.data[idx] = roughVal;
    rImg.data[idx + 1] = roughVal;
    rImg.data[idx + 2] = roughVal;
    rImg.data[idx + 3] = 255;
  }
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  // Subtle pressed dosage ring & score indentation on bump map
  bCtx.strokeStyle = 'rgba(70, 70, 70, 0.55)';
  bCtx.lineWidth = 4;
  bCtx.beginPath();
  bCtx.arc(size / 2, size / 2, size * 0.42, 0, Math.PI * 2);
  bCtx.stroke();

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

  disposables.push(bumpMap, roughnessMap);
  return { bumpMap, roughnessMap };
}

/**
 * Procedural satin-lacquer capsule texture with subtle pharmaceutical micro-imprint & grain.
 */
function createCapsuleTextures(disposables) {
  const w = 256;
  const h = 256;
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d');

  const rand = createRng(44118);
  rCtx.fillStyle = '#242424';
  rCtx.fillRect(0, 0, w, h);
  for (let i = 0; i < 4200; i += 1) {
    const x = rand() * w;
    const y = rand() * h;
    const shade = Math.round(28 + rand() * 34);
    rCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
    rCtx.fillRect(x, y, 1.5, 1.5);
  }

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  disposables.push(roughnessMap);
  return { roughnessMap };
}

function makeCapsuleMesh(colorA, colorB, radius, length, capsuleTex) {
  const group = new THREE.Group();
  const halfLen = length * 0.5;
  const domeGeoA = new THREE.SphereGeometry(radius, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.5);
  const bodyGeoA = new THREE.CylinderGeometry(radius, radius, halfLen, 28, 1, false);
  const bodyGeoB = new THREE.CylinderGeometry(radius * 0.96, radius * 0.96, halfLen, 28, 1, false);
  const domeGeoB = new THREE.SphereGeometry(radius * 0.96, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.5);

  const matA = new THREE.MeshPhysicalMaterial({
    color: colorA,
    roughness: 0.22,
    roughnessMap: capsuleTex.roughnessMap,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.35,
  });

  const matB = new THREE.MeshPhysicalMaterial({
    color: colorB,
    roughness: 0.28,
    roughnessMap: capsuleTex.roughnessMap,
    metalness: 0.04,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.15,
  });

  const cylA = new THREE.Mesh(bodyGeoA, matA);
  cylA.position.y = halfLen * 0.5;
  const capA = new THREE.Mesh(domeGeoA, matA);
  capA.position.y = halfLen;

  const cylB = new THREE.Mesh(bodyGeoB, matB);
  cylB.position.y = -halfLen * 0.5;
  const capB = new THREE.Mesh(domeGeoB, matB);
  capB.rotation.x = Math.PI;
  capB.position.y = -halfLen;

  // Fine dark seam ring where capsule halves lock
  const seamGeo = new THREE.TorusGeometry(radius * 0.985, radius * 0.028, 10, 32);
  const seamMat = new THREE.MeshStandardMaterial({
    color: 0x050a18,
    roughness: 0.6,
    metalness: 0.2,
  });
  const seam = new THREE.Mesh(seamGeo, seamMat);
  seam.rotation.x = Math.PI * 0.5;

  [cylA, capA, cylB, capB, seam].forEach((m) => {
    m.castShadow = true;
    m.receiveShadow = true;
  });

  group.add(cylA, capA, cylB, capB, seam);
  return group;
}

function makeTabletMesh(color, radius, height, tabletTex) {
  const group = new THREE.Group();
  const points = [
    new THREE.Vector2(0, -height * 0.5),
    new THREE.Vector2(radius * 0.76, -height * 0.5),
    new THREE.Vector2(radius, -height * 0.22),
    new THREE.Vector2(radius, height * 0.22),
    new THREE.Vector2(radius * 0.76, height * 0.5),
    new THREE.Vector2(0, height * 0.5),
  ];
  const geo = new THREE.LatheGeometry(points, 36);
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.78,
    roughnessMap: tabletTex.roughnessMap,
    bumpMap: tabletTex.bumpMap,
    bumpScale: 0.008,
    metalness: 0.02,
    clearcoat: 0.08,
    clearcoatRoughness: 0.65,
    envMapIntensity: 0.85,
  });

  const disc = new THREE.Mesh(geo, mat);
  disc.castShadow = true;
  disc.receiveShadow = true;
  group.add(disc);

  // Crisp debossed score groove across the tablet face
  const grooveGeo = new THREE.BoxGeometry(radius * 1.48, 0.014, 0.02);
  const grooveMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color).multiplyScalar(0.55),
    roughness: 0.9,
  });
  const groove = new THREE.Mesh(grooveGeo, grooveMat);
  groove.position.y = height * 0.49;
  groove.receiveShadow = true;
  group.add(groove);

  return group;
}

function makeCapletMesh(color, bandColor, capsuleTex) {
  const group = new THREE.Group();
  const geo = new THREE.CapsuleGeometry(0.155, 0.34, 16, 28);
  geo.scale(1.18, 1.0, 0.72);
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.3,
    roughnessMap: capsuleTex.roughnessMap,
    metalness: 0.08,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.25,
  });
  const body = new THREE.Mesh(geo, mat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  if (bandColor) {
    const bandGeo = new THREE.CylinderGeometry(0.159, 0.159, 0.045, 28);
    bandGeo.scale(1.18, 1.0, 0.72);
    const bandMat = new THREE.MeshPhysicalMaterial({
      color: bandColor,
      roughness: 0.18,
      metalness: 0.35,
      clearcoat: 0.9,
      envMapIntensity: 1.4,
    });
    const band = new THREE.Mesh(bandGeo, bandMat);
    band.castShadow = true;
    band.receiveShadow = true;
    group.add(band);
  }
  return group;
}

function makeGlassSoftgelMesh(color, attenuation) {
  const geo = new THREE.CapsuleGeometry(0.165, 0.24, 16, 28);
  geo.scale(1.06, 1.0, 0.9);
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.06,
    metalness: 0.02,
    transmission: 0.62,
    thickness: 0.8,
    ior: 1.52,
    attenuationColor: new THREE.Color(attenuation),
    attenuationDistance: 0.65,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.75,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function PillExplosion3D() {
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
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.pointerEvents = 'none';
    container.appendChild(renderer.domElement);

    const envTarget = buildCinemaStudioEnv(renderer);

    const scene = new THREE.Scene();
    scene.environment = envTarget.texture;
    // Deep royal-navy atmospheric depth fog so distant pills fade naturally into backdrop
    scene.fog = new THREE.FogExp2(0x061026, 0.068);

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 480;
    // Tighter 34deg telephoto macro lens for flattering cinematic perspective
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 45);
    camera.position.set(-0.3, 0.15, 10.2);
    renderer.setSize(width, height, false);

    // Dramatic Chiaroscuro + Royal Back-Rim Cinematography (low ambient!)
    scene.add(new THREE.HemisphereLight(0xc2d8ff, 0x030817, 0.24));

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 3.1);
    keyLight.position.set(-5.2, 6.2, 5.4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    keyLight.shadow.radius = 2.6;
    scene.add(keyLight);

    // Strong cool sapphire rim light carving crisp silhouettes out of dark royal blue
    const royalRim = new THREE.DirectionalLight(0x63a2ff, 3.4);
    royalRim.position.set(6.8, 2.2, -4.5);
    scene.add(royalRim);

    // Subtle warm apothecary accent kicker from lower-left
    const warmKicker = new THREE.PointLight(0xffb870, 1.4, 16, 1.8);
    warmKicker.position.set(-3.5, -3.5, 4.0);
    scene.add(warmKicker);

    const texDisposables = [];
    const tabletTex = createTabletTextures(texDisposables);
    const capsuleTex = createCapsuleTextures(texDisposables);

    const rand = createRng(202612);
    const items = [];

    // Cohesive Editorial Royal-Blue, Obsidian, Porcelain & Smoked-Glass Palette
    const capsulePalettes = [
      [0x1946bd, 0xdce3f2], // Deep Royal Cobalt & Clinical Porcelain
      [0x111a30, 0xcbd5ea], // Obsidian Navy & Cool Ivory
      [0x245df2, 0x0b1633], // Electric Sapphire & Midnight
      [0x9ab4e8, 0xf2f5fc], // Brushed Ice Titanium & Porcelain
      [0x8f5b28, 0xe8dfd1], // Apothecary Bronze & Warm Cream
    ];
    const tabletColors = [0xd6dce8, 0x9ab4e2, 0x203b7a, 0xe3e7f0];
    const capletPalettes = [
      [0x152347, 0x6ea6ff], // Midnight Slate & Sapphire Band
      [0xdde3f0, 0x245df2], // Matte Porcelain & Cobalt Band
      [0x2449a8, 0xc3d6fa], // Royal Blue & Silver Band
    ];
    const softgelPalettes = [
      [0x4f8eff, 0x10389c], // Smoked Sapphire Glass
      [0xd89146, 0x6e370a], // Amber Apothecary Glass
      [0x8fc0ff, 0x1d4fd8], // Ice Crystal Glass
    ];

    const COUNT = 38;
    for (let i = 0; i < COUNT; i += 1) {
      const kindRoll = rand();
      let mesh;
      let baseScale;

      if (kindRoll < 0.38) {
        const pal = capsulePalettes[Math.floor(rand() * capsulePalettes.length)];
        mesh = makeCapsuleMesh(pal[0], pal[1], 0.21, 0.42, capsuleTex);
        baseScale = 0.64 + rand() * 0.72;
      } else if (kindRoll < 0.65) {
        const col = tabletColors[Math.floor(rand() * tabletColors.length)];
        mesh = makeTabletMesh(col, 0.26, 0.115, tabletTex);
        baseScale = 0.62 + rand() * 0.7;
      } else if (kindRoll < 0.82) {
        const pal = capletPalettes[Math.floor(rand() * capletPalettes.length)];
        mesh = makeCapletMesh(pal[0], pal[1], capsuleTex);
        baseScale = 0.65 + rand() * 0.68;
      } else if (kindRoll < 0.93) {
        const pal = softgelPalettes[Math.floor(rand() * softgelPalettes.length)];
        mesh = makeGlassSoftgelMesh(pal[0], pal[1]);
        baseScale = 0.65 + rand() * 0.65;
      } else {
        // Subtle metallic titanium micro-spheres for depth sparkle
        const geo = new THREE.SphereGeometry(0.068, 16, 16);
        const mat = new THREE.MeshStandardMaterial({
          color: 0xa8c5fa,
          metalness: 0.88,
          roughness: 0.18,
          envMapIntensity: 1.5,
        });
        mesh = new THREE.Mesh(geo, mat);
        baseScale = 0.55 + rand() * 0.7;
      }

      // Asymmetric diagonal burst from far-right edge
      const originX = 6.2 + rand() * 2.4;
      const originY = 0.35 + (rand() - 0.5) * 1.4;
      const originZ = -0.8 + (rand() - 0.5) * 1.6;

      // Hero composition: layered foreground/midground/background depth
      const isHero = i < 3;
      const spreadT = rand();
      const targetX = isHero
        ? 0.4 + (rand() - 0.5) * 2.6
        : 3.4 - Math.pow(spreadT, 0.85) * 5.6 + (rand() - 0.5) * 0.65;
      const angle = (rand() - 0.5) * Math.PI * 0.82;
      const targetY = isHero
        ? (rand() - 0.5) * 2.1
        : clampVal(Math.sin(angle) * (1.1 + spreadT * 2.0), -2.4, 2.4);
      const targetZ = isHero ? 1.5 + rand() * 0.9 : -2.6 + rand() * 3.8;

      const depthScale = isHero ? baseScale * 1.18 : baseScale * (0.9 + targetZ * 0.07);
      mesh.scale.setScalar(clampVal(depthScale, 0.38, 1.55));
      scene.add(mesh);

      items.push({
        mesh,
        origin: new THREE.Vector3(originX, originY, originZ),
        target: new THREE.Vector3(targetX, targetY, targetZ),
        rotStart: new THREE.Euler(rand() * 6, rand() * 6, rand() * 6),
        rotVel: new THREE.Vector3(
          (rand() - 0.5) * 0.32,
          (rand() - 0.5) * 0.38,
          (rand() - 0.5) * 0.28
        ),
        burstSpin: new THREE.Vector3(
          (rand() - 0.5) * 4.2,
          (rand() - 0.5) * 4.6,
          (rand() - 0.5) * 3.6
        ),
        delay: rand() * 0.32,
        floatAmp: 0.06 + rand() * 0.11,
        floatFreq: 0.45 + rand() * 0.65,
        phase: rand() * Math.PI * 2,
      });
    }

    const pointer = { targetX: 0, targetY: 0, smoothX: 0, smoothY: 0 };
    const onPointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pointer.targetX = clampVal(nx, -1, 1);
      pointer.targetY = clampVal(ny, -1, 1);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    let isVisible = false;
    let burstElapsed = 0;
    let lastTime = performance.now();

    const triggerBurst = () => {
      burstElapsed = 0;
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const nowVis = entry.isIntersecting;
          if (nowVis && !isVisible) {
            triggerBurst();
          }
          isVisible = nowVis;
          if (isVisible && !reducedMotion && !rafId) {
            lastTime = performance.now();
            rafId = requestAnimationFrame(renderFrame);
          }
        });
      },
      { threshold: 0.12 }
    );
    observer.observe(container);

    const onResize = () => {
      if (disposed) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);

    const updateScene = (elapsed) => {
      pointer.smoothX += (pointer.targetX - pointer.smoothX) * 0.05;
      pointer.smoothY += (pointer.targetY - pointer.smoothY) * 0.05;

      // Weighty, slow-motion cinema burst followed by suspended zero-G drift
      const cycleDuration = 14.0;
      const cycleTime = elapsed % cycleDuration;

      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        const localT = clampVal((cycleTime - it.delay) / 2.6, 0, 1);
        const easeOutExpo = localT === 1 ? 1 : 1 - Math.pow(2, -8.0 * localT);
        const resetBlend =
          cycleTime > cycleDuration - 1.1
            ? clampVal((cycleTime - (cycleDuration - 1.1)) / 1.1, 0, 1)
            : 0;
        const resetEase = resetBlend * resetBlend * (3 - 2 * resetBlend);

        const posMix = easeOutExpo * (1 - resetEase);

        const floatX = Math.cos(elapsed * it.floatFreq + it.phase) * it.floatAmp * 0.65 * posMix;
        const floatY = Math.sin(elapsed * it.floatFreq * 1.12 + it.phase) * it.floatAmp * posMix;
        const parallaxX = pointer.smoothX * (0.24 + it.target.z * 0.07) * posMix;
        const parallaxY = -pointer.smoothY * (0.18 + it.target.z * 0.05) * posMix;

        it.mesh.position.lerpVectors(it.origin, it.target, posMix);
        it.mesh.position.x += floatX + parallaxX;
        it.mesh.position.y += floatY + parallaxY;

        const spinTime = Math.min(cycleTime, 2.8) + elapsed * 0.16;
        it.mesh.rotation.set(
          it.rotStart.x + it.burstSpin.x * (1 - Math.exp(-spinTime * 1.25)) + it.rotVel.x * elapsed,
          it.rotStart.y + it.burstSpin.y * (1 - Math.exp(-spinTime * 1.25)) + it.rotVel.y * elapsed,
          it.rotStart.z + it.burstSpin.z * (1 - Math.exp(-spinTime * 1.25)) + it.rotVel.z * elapsed
        );
      }

      // Gentle breathing telephoto camera drift
      camera.position.x = -0.3 + Math.sin(elapsed * 0.25) * 0.15 + pointer.smoothX * 0.28;
      camera.position.y = 0.15 + Math.cos(elapsed * 0.2) * 0.1 - pointer.smoothY * 0.2;
      camera.lookAt(0.35, 0, 0);
    };

    const renderFrame = (now) => {
      if (disposed) return;
      if (!isVisible && !reducedMotion) {
        rafId = null;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;
      burstElapsed += dt;

      updateScene(burstElapsed);
      renderer.render(scene, camera);

      if (!reducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    if (reducedMotion) {
      updateScene(2.8);
      renderer.render(scene, camera);
    } else {
      updateScene(0);
      renderer.render(scene, camera);
    }

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      texDisposables.forEach((t) => t.dispose());
      scene.traverse((obj) => {
        if (obj.isMesh) {
          if (obj.geometry) obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m && m.dispose());
        }
      });
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, []);

  return <div ref={hostRef} className="pill-explosion-canvas-host" aria-hidden="true" />;
}
