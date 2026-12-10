import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const SCENE_FOV = 38;
const SCENE_CAMERA_Z = 8.9;

function createRendererAndEnv(container, zIndex) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.position = 'absolute';
  renderer.domElement.style.inset = '0';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.pointerEvents = 'none';
  renderer.domElement.style.zIndex = String(zIndex);
  container.appendChild(renderer.domElement);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const room = new RoomEnvironment();
  const envTarget = pmrem.fromScene(room, 0.04);
  room.dispose();

  return { renderer, pmrem, envTarget };
}

function addStudioLights(scene) {
  // Subtle royal-blue bounce hemisphere keeps shadowed sides sculpted instead of flat
  const hemiLight = new THREE.HemisphereLight(0xeef3ff, 0x10285e, 0.58);
  scene.add(hemiLight);

  scene.add(new THREE.AmbientLight(0xf2f6ff, 0.2));

  // Primary angled studio key light casting crisp soft shadows across tablet, clip & pen
  const keyLight = new THREE.DirectionalLight(0xfff5e4, 2.7);
  keyLight.position.set(-4.2, 5.6, 6.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 22;
  keyLight.shadow.camera.left = -5.5;
  keyLight.shadow.camera.right = 5.5;
  keyLight.shadow.camera.top = 5.5;
  keyLight.shadow.camera.bottom = -5.5;
  keyLight.shadow.bias = -0.00035;
  keyLight.shadow.normalBias = 0.018;
  keyLight.shadow.radius = 3.2;
  scene.add(keyLight);

  // Luminous royal-blue rim light to separate edges & metallic trim against the dark backdrop
  const rimLight = new THREE.DirectionalLight(0x7da8ff, 1.9);
  rimLight.position.set(5.5, 3.2, -3.5);
  scene.add(rimLight);

  // Cool lower-left contour fill for bevel & barrel definition
  const contourFill = new THREE.DirectionalLight(0xb7d0ff, 0.85);
  contourFill.position.set(-5.5, -2.6, 2.8);
  scene.add(contourFill);

  // Warm specular accent light for live nib, clip, and lacquer highlights
  const specularAccent = new THREE.PointLight(0xfff0d4, 1.25, 18, 1.5);
  specularAccent.position.set(1.8, 1.8, 5.2);
  scene.add(specularAccent);

  return keyLight;
}

function createPrescriptionPaperTexture(maxAnisotropy) {
  const W = 744;
  const H = 1064;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Subtle deterministic cotton paper fiber grain tile
  const grainCanvas = document.createElement('canvas');
  grainCanvas.width = 256;
  grainCanvas.height = 256;
  const gCtx = grainCanvas.getContext('2d');
  let seed = 133742;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 3200; i += 1) {
    const gx = rand() * 256;
    const gy = rand() * 256;
    const isFiber = rand() > 0.72;
    gCtx.fillStyle = rand() > 0.45 ? 'rgba(115, 102, 82, 0.03)' : 'rgba(255, 255, 255, 0.04)';
    if (isFiber) {
      gCtx.fillRect(gx, gy, 1.8 + rand() * 3.5, 0.7);
    } else {
      gCtx.fillRect(gx, gy, 1, 1);
    }
  }
  const grainPattern = ctx.createPattern(grainCanvas, 'repeat');

  const drawTextCrisp = (text, x, y, strokeWidth = 0) => {
    ctx.fillText(text, x, y);
    if (strokeWidth > 0) {
      ctx.lineWidth = strokeWidth;
      ctx.strokeText(text, x, y);
    }
  };

  const drawSheet = () => {
    ctx.clearRect(0, 0, W, H);

    // 1. Clean bright natural white paper with subtle warm ivory perimeter
    const baseGrad = ctx.createRadialGradient(W * 0.5, H * 0.42, W * 0.14, W * 0.5, H * 0.5, H * 0.84);
    baseGrad.addColorStop(0, '#fcfaf4');
    baseGrad.addColorStop(0.72, '#f9f6ee');
    baseGrad.addColorStop(1, '#f3eee2');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, W, H);

    if (grainPattern) {
      ctx.fillStyle = grainPattern;
      ctx.fillRect(0, 0, W, H);
    }

    // Soft paper depth shadow directly under metallic clip (~y 0..145)
    const clipShadow = ctx.createLinearGradient(0, 100, 0, 148);
    clipShadow.addColorStop(0, 'rgba(16, 20, 26, 0.09)');
    clipShadow.addColorStop(1, 'rgba(16, 20, 26, 0)');
    ctx.fillStyle = clipShadow;
    ctx.fillRect(0, 100, W, 48);

    const marginL = 58;
    const marginR = W - 58;

    // 2. Crisp Printed Clinic Header (positioned safely below clipboard clip)
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.lineJoin = 'round';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '1.6px';
    ctx.font = '800 18px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = '#04060a';
    ctx.strokeStyle = '#04060a';
    drawTextCrisp('BROOKLYN HEIGHTS FAMILY PRACTICE', marginL, 168, 0.35);

    if ('letterSpacing' in ctx) ctx.letterSpacing = '0.2px';
    ctx.font = '600 12.5px "DM Sans", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = '#121923';
    ctx.strokeStyle = '#121923';
    drawTextCrisp('142 Montague Street, Brooklyn, NY 11201  ·  Tel (718) 555-0194', marginL, 190, 0.25);

    // Prominent serif Rx emblem on upper-right
    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    ctx.textAlign = 'right';
    ctx.font = 'italic 500 66px "Instrument Serif", Georgia, "Times New Roman", serif';
    ctx.fillStyle = '#04060a';
    ctx.strokeStyle = '#04060a';
    drawTextCrisp('Rx', marginR, 208, 0.45);

    // Patient & Date fields
    ctx.textAlign = 'left';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '1.1px';
    ctx.font = '700 10.5px "DM Sans", sans-serif';
    ctx.fillStyle = '#17202c';
    ctx.fillText('PATIENT', marginL, 228);

    if ('letterSpacing' in ctx) ctx.letterSpacing = '0.2px';
    ctx.font = '600 13.5px "DM Sans", sans-serif';
    ctx.fillStyle = '#04060a';
    ctx.strokeStyle = '#04060a';
    drawTextCrisp('M. Vance', marginL + 60, 228, 0.25);

    ctx.strokeStyle = 'rgba(8, 12, 18, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(marginL + 56, 233);
    ctx.lineTo(328, 233);
    ctx.stroke();

    if ('letterSpacing' in ctx) ctx.letterSpacing = '1.1px';
    ctx.font = '700 10.5px "DM Sans", sans-serif';
    ctx.fillStyle = '#17202c';
    ctx.fillText('DATE', 352, 228);

    if ('letterSpacing' in ctx) ctx.letterSpacing = '0.2px';
    ctx.font = '600 13.5px "DM Sans", sans-serif';
    ctx.fillStyle = '#04060a';
    ctx.strokeStyle = '#04060a';
    drawTextCrisp('14 Oct · Rx #4082', 394, 228, 0.25);

    ctx.strokeStyle = 'rgba(8, 12, 18, 0.42)';
    ctx.beginPath();
    ctx.moveTo(390, 233);
    ctx.lineTo(marginR - 78, 233);
    ctx.stroke();

    // Subtle horizontal header divider
    ctx.strokeStyle = 'rgba(6, 10, 16, 0.56)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(marginL, 255);
    ctx.lineTo(marginR, 255);
    ctx.stroke();

    // 3. Spacious writing area with 4 faint horizontal writing guidelines
    // Aligned to the SVG stroke rows (52% vertical center, 480:195 aspect)
    const guideYs = [489, 553, 616, 680];
    ctx.strokeStyle = 'rgba(10, 15, 22, 0.16)';
    ctx.lineWidth = 1.25;
    guideYs.forEach((gy) => {
      ctx.beginPath();
      ctx.moveTo(marginL, gy);
      ctx.lineTo(marginR, gy);
      ctx.stroke();
    });

    if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  };

  drawSheet();
  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = true;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, maxAnisotropy || 4);
  texture.needsUpdate = true;

  if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      drawSheet();
      texture.needsUpdate = true;
    });
  }

  return texture;
}

function makeShadowTex(innerAlpha, midAlpha) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 6, 64, 64, 62);
  grad.addColorStop(0, `rgba(3, 8, 22, ${innerAlpha})`);
  grad.addColorStop(0.5, `rgba(3, 8, 22, ${midAlpha})`);
  grad.addColorStop(1, 'rgba(3, 8, 22, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function disposeSceneResources(scene, disposables, ctxObj) {
  disposables.forEach((d) => d.dispose());
  scene.traverse((obj) => {
    if (obj.isMesh) {
      if (obj.geometry) obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => {
        if (!m) return;
        Object.values(m).forEach((val) => {
          if (val && val.isTexture) val.dispose();
        });
        m.dispose();
      });
    }
  });
  ctxObj.envTarget.dispose();
  ctxObj.pmrem.dispose();
  ctxObj.renderer.dispose();
  if (ctxObj.renderer.domElement.parentNode) {
    ctxObj.renderer.domElement.parentNode.removeChild(ctxObj.renderer.domElement);
  }
}

export function ClipboardAndPen3D({
  sceneStateRef,
  overlayRef,
  onPaperMetrics,
  clipboardUrl = '/models/paper-tablet.glb',
  penUrl = '/models/fountain-pen.glb',
}) {
  const hostRef = useRef(null);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return undefined;

    let disposed = false;
    let rafId = null;

    // Layer 10: 3D Clipboard | Layer 11 (HTML): Ink & Scan Overlay | Layer 12: 3D Fountain Pen
    const clipCtx = createRendererAndEnv(container, 10);
    const penCtx = createRendererAndEnv(container, 12);

    const clipScene = new THREE.Scene();
    clipScene.environment = clipCtx.envTarget.texture;
    addStudioLights(clipScene);

    const penScene = new THREE.Scene();
    penScene.environment = penCtx.envTarget.texture;
    addStudioLights(penScene);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(SCENE_FOV, width / height, 0.05, 100);
    camera.position.set(0, 0, SCENE_CAMERA_Z);
    clipCtx.renderer.setSize(width, height, false);
    penCtx.renderer.setSize(width, height, false);

    // Soft ambient backdrop halo + real directional shadow catcher behind the 3D tablet
    const clipShadowTex = makeShadowTex(0.46, 0.2);
    const clipShadowMat = new THREE.MeshBasicMaterial({
      map: clipShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    });
    const clipShadowGeo = new THREE.PlaneGeometry(4.2, 5.3);
    const clipShadow = new THREE.Mesh(clipShadowGeo, clipShadowMat);
    clipScene.add(clipShadow);

    const clipDeskShadowGeo = new THREE.PlaneGeometry(14, 14);
    const clipDeskShadowMat = new THREE.ShadowMaterial({
      color: 0x020612,
      opacity: 0.48,
      transparent: true,
      depthWrite: false,
    });
    const clipDeskShadowPlane = new THREE.Mesh(clipDeskShadowGeo, clipDeskShadowMat);
    clipDeskShadowPlane.receiveShadow = true;
    clipScene.add(clipDeskShadowPlane);

    // Real directional 3D pen shadow catcher synced to the clipboard paper plane
    const penPaperShadowGeo = new THREE.PlaneGeometry(1, 1);
    const penPaperShadowMat = new THREE.ShadowMaterial({
      color: 0x061026,
      opacity: 0.36,
      transparent: true,
      depthWrite: false,
    });
    const penPaperShadowPlane = new THREE.Mesh(penPaperShadowGeo, penPaperShadowMat);
    penPaperShadowPlane.receiveShadow = true;
    penScene.add(penPaperShadowPlane);

    // Subtle soft secondary barrel spread + crisp pinpoint nib contact shadow
    const penShadowTex = makeShadowTex(0.18, 0.06);
    const penShadowMat = new THREE.MeshBasicMaterial({
      map: penShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    });
    const penShadowGeo = new THREE.PlaneGeometry(1.15, 0.28);
    const penShadow = new THREE.Mesh(penShadowGeo, penShadowMat);
    penScene.add(penShadow);

    const nibShadowTex = makeShadowTex(0.42, 0.14);
    const nibShadowMat = new THREE.MeshBasicMaterial({
      map: nibShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0,
    });
    const nibShadowGeo = new THREE.PlaneGeometry(0.22, 0.18);
    const nibShadow = new THREE.Mesh(nibShadowGeo, nibShadowMat);
    penScene.add(nibShadow);

    const clipDisposables = [
      clipShadowGeo,
      clipShadowMat,
      clipShadowTex,
      clipDeskShadowGeo,
      clipDeskShadowMat,
    ];
    const penDisposables = [
      penPaperShadowGeo,
      penPaperShadowMat,
      penShadowGeo,
      penShadowMat,
      penShadowTex,
      nibShadowGeo,
      nibShadowMat,
      nibShadowTex,
    ];

    // Shared coordinate pivots
    const clipboardPivot = new THREE.Group();
    clipboardPivot.rotation.order = 'YXZ';
    clipScene.add(clipboardPivot);

    const penNibAnchor = new THREE.Group();
    penScene.add(penNibAnchor);
    const penPivot = new THREE.Group();
    penPivot.rotation.order = 'YXZ';
    penNibAnchor.add(penPivot);

    let clipboardLoaded = false;
    let penLoaded = false;
    const clipboardMaterials = [];
    const penMaterials = [];

    const paperInfo = {
      cx: 0,
      cy: -0.06,
      frontZ: 0.12,
      width: 2.5,
      height: 3.55,
    };

    let responsiveScale = 1;
    const updateResponsiveScale = () => {
      if (!container || disposed) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const aspect = w / h;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      clipCtx.renderer.setSize(w, h, false);
      penCtx.renderer.setSize(w, h, false);

      responsiveScale = Math.min(1, Math.max(0.56, aspect / 1.15));
      clipboardPivot.scale.setScalar(responsiveScale);
      penPivot.scale.setScalar(responsiveScale);

      if (onPaperMetrics) {
        const focalPx = (h / 2) / Math.tan(THREE.MathUtils.degToRad(SCENE_FOV / 2));
        const pxPerUnit = focalPx / SCENE_CAMERA_Z;
        onPaperMetrics({
          widthPx: paperInfo.width * pxPerUnit * responsiveScale,
          heightPx: paperInfo.height * pxPerUnit * responsiveScale,
        });
      }
    };

    const loader = new GLTFLoader();

    // Load 1: Paper/Clipboard GLB
    loader.load(
      clipboardUrl,
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        root.updateMatrixWorld(true);

        const fullBox = new THREE.Box3().setFromObject(root);
        const fullSize = new THREE.Vector3();
        const fullCenter = new THREE.Vector3();
        fullBox.getSize(fullSize);
        fullBox.getCenter(fullCenter);

        const targetHeight = 3.85;
        const normScale = targetHeight / Math.max(0.001, fullSize.y);

        let paperTex = null;
        let paperMesh = null;
        root.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            const isPaperObj =
              obj.name.includes('Plane005') ||
              obj.name.includes('Plane.005') ||
              obj.name.includes('Material002');
            if (isPaperObj) paperMesh = obj;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => {
              if (!m) return;
              const isPaperMat =
                isPaperObj ||
                (m.name && (m.name.includes('Material002') || m.name.includes('Material.002')));
              if (isPaperMat) {
                if (!paperTex) {
                  paperTex = createPrescriptionPaperTexture(
                    clipCtx.renderer.capabilities.getMaxAnisotropy()
                  );
                  clipDisposables.push(paperTex);
                }
                // Replace the GLB's baked sample IEEE text texture with high-resolution
                // custom medical prescription stationery while keeping the real 3D mesh.
                if (m.map && m.map !== paperTex) m.map.dispose();
                if (m.roughnessMap) { m.roughnessMap.dispose(); m.roughnessMap = null; }
                if (m.metalnessMap) { m.metalnessMap.dispose(); m.metalnessMap = null; }
                m.map = paperTex;
                // Slightly tempered base tint keeps crisp header legibility under ACESFilmic lighting
                m.color.setHex(0xe5e1d7);
                m.metalness = 0;
                m.roughness = 0.96;
                m.specularIntensity = 0.08;
                m.envMapIntensity = 0.12;
              } else {
                m.envMapIntensity = 1.25;
              }
              m.transparent = false;
              m.depthWrite = true;
              m.opacity = 1;
              m.needsUpdate = true;
              clipboardMaterials.push(m);
            });
          }
        });

        const normGroup = new THREE.Group();
        normGroup.scale.setScalar(normScale);
        const centerOffset = new THREE.Group();
        centerOffset.position.set(-fullCenter.x, -fullCenter.y, -fullCenter.z);
        centerOffset.add(root);
        normGroup.add(centerOffset);
        normGroup.updateMatrixWorld(true);
        if (paperMesh) {
          const pBox = new THREE.Box3().setFromObject(paperMesh);
          const pMin = pBox.min;
          const pMax = pBox.max;
          paperInfo.cx = (pMin.x + pMax.x) * 0.5;
          paperInfo.cy = (pMin.y + pMax.y) * 0.5;
          paperInfo.frontZ = pMax.z + 0.006;
          paperInfo.width = pMax.x - pMin.x;
          paperInfo.height = pMax.y - pMin.y;
        }
        clipboardPivot.add(normGroup);

        clipboardLoaded = true;
        updateResponsiveScale();
      },
      undefined,
      () => {}
    );

    // Load 2: Luxury Fountain Pen GLB
    loader.load(
      penUrl,
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        root.updateMatrixWorld(true);

        let chromeMesh = null;
        root.traverse((obj) => {
          if (obj.isMesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            if (obj.name.toLowerCase().includes('chrome')) chromeMesh = obj;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => {
              if (!m) return;
              m.envMapIntensity = 1.55;
              m.transparent = false;
              m.depthWrite = true;
              m.opacity = 1;
              if (m.name === 'Chrome') {
                m.metalness = 1.0;
                m.roughness = 0.12;
                m.color.setHex(0xe8cf96);
              }
              m.needsUpdate = true;
              penMaterials.push(m);
            });
          }
        });

        let nibWorld = new THREE.Vector3();
        let capWorld = new THREE.Vector3(0, 1, 0);
        let clipWorld = new THREE.Vector3(0, 0, 1);

        if (chromeMesh) {
          chromeMesh.updateMatrixWorld(true);
          nibWorld.set(-14.392808, -0.061842, 0.047581).applyMatrix4(chromeMesh.matrixWorld);
          capWorld.set(14.048106, -0.059486, 0.002983).applyMatrix4(chromeMesh.matrixWorld);
          clipWorld.set(6.0, 1.4, 0.0).applyMatrix4(chromeMesh.matrixWorld);
        } else {
          const box = new THREE.Box3().setFromObject(root);
          nibWorld.set(box.min.x, (box.min.y + box.max.y) / 2, (box.min.z + box.max.z) / 2);
          capWorld.set(box.max.x, (box.min.y + box.max.y) / 2, (box.min.z + box.max.z) / 2);
        }

        const rawLength = Math.max(0.001, capWorld.distanceTo(nibWorld));
        // Slightly fuller fountain pen scale paired with natural 3D foreshortening
        const normScale = 2.82 / rawLength;

        const yAxis = capWorld.clone().sub(nibWorld).normalize();
        const rawUp = clipWorld.clone().sub(nibWorld);
        const zAxis = rawUp.sub(yAxis.clone().multiplyScalar(rawUp.dot(yAxis))).normalize();
        const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis).normalize();

        const invBasis = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis).invert();
        const normGroup = new THREE.Group();
        normGroup.scale.setScalar(normScale);
        normGroup.quaternion.setFromRotationMatrix(invBasis);

        const innerOffsetGroup = new THREE.Group();
        innerOffsetGroup.position.copy(nibWorld.clone().negate());
        innerOffsetGroup.add(root);
        normGroup.add(innerOffsetGroup);

        penPivot.add(normGroup);
        penLoaded = true;
      },
      undefined,
      () => {}
    );

    updateResponsiveScale();
    const resizeObserver = new ResizeObserver(updateResponsiveScale);
    resizeObserver.observe(container);

    const pointer = {
      targetX: 0,
      targetY: 0,
      smoothX: 0,
      smoothY: 0,
      hovered: false,
      hoverMix: 0,
      dragX: 0,
      dragY: 0,
      isDragging: false,
      dragStartX: 0,
      dragStartY: 0,
    };

    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;

    const onPointerMove = (e) => {
      if (isCoarsePointer) return;
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / (rect.width || 1)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / (rect.height || 1)) * 2 - 1;
      pointer.targetX = Math.max(-1, Math.min(1, nx));
      pointer.targetY = Math.max(-1, Math.min(1, ny));
      pointer.hovered = Math.abs(nx) < 0.36 && Math.abs(ny) < 0.56;

      if (pointer.isDragging) {
        const dx = (e.clientX - pointer.dragStartX) / 260;
        const dy = (e.clientY - pointer.dragStartY) / 260;
        pointer.dragX = Math.max(-0.18, Math.min(0.18, dx));
        pointer.dragY = Math.max(-0.14, Math.min(0.14, dy));
      }
    };

    const onPointerDown = (e) => {
      if (isCoarsePointer || !pointer.hovered) return;
      const st = sceneStateRef.current;
      if (!st || !st.dragAllowed) return;
      pointer.isDragging = true;
      pointer.dragStartX = e.clientX;
      pointer.dragStartY = e.clientY;
    };

    const onPointerUp = () => {
      pointer.isDragging = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });

    const smoothClip = { x: -7.5, y: 0.4, z: -3.4, rx: 0.25, ry: 0.55, rz: -0.2, opacity: 0 };
    const smoothPen = { x: 7.5, y: 1.5, z: 2.2, rx: 0.6, ry: -1.4, rz: -1.1, opacity: 0 };
    const tmpLocal = new THREE.Vector3();
    const startClock = performance.now();

    const renderLoop = (now) => {
      if (disposed) return;
      rafId = requestAnimationFrame(renderLoop);

      const st = sceneStateRef.current;
      if (!st) return;

      const elapsed = (now - startClock) * 0.001;
      const k = 0.24;

      pointer.smoothX += (pointer.targetX - pointer.smoothX) * 0.08;
      pointer.smoothY += (pointer.targetY - pointer.smoothY) * 0.08;
      if (!pointer.isDragging) {
        pointer.dragX *= 0.9;
        pointer.dragY *= 0.9;
      }
      const pointerStrength = st.pointerWeight || 0;
      const hoverTarget = pointer.hovered && pointerStrength > 0.2 ? 1 : 0;
      pointer.hoverMix += (hoverTarget - pointer.hoverMix) * 0.08;

      const floatY = Math.sin(elapsed * 1.45) * 0.022 * (st.floatWeight || 0);
      const floatRot = Math.cos(elapsed * 1.1) * 0.008 * (st.floatWeight || 0);

      const attachMix =
        st.pen.attachMix !== undefined ? st.pen.attachMix : st.pen.attached ? 1 : 0;
      const nibPress =
        attachMix > 0.85 ? Math.max(0, 1 - (st.pen.lift || 0) * 2.5) * attachMix : 0;

      const targetClipX = st.clip.x;
      const targetClipY = st.clip.y + floatY;
      const targetClipZ = st.clip.z + pointer.hoverMix * 0.14 - nibPress * 0.009;
      const targetClipRx =
        st.clip.rx +
        (-pointer.smoothY * 0.065 + pointer.dragY) * pointerStrength +
        nibPress * ((st.pen.v - 0.5) * 0.014);
      const targetClipRy =
        st.clip.ry +
        (pointer.smoothX * 0.085 + pointer.dragX) * pointerStrength +
        nibPress * ((st.pen.u - 0.5) * 0.012);
      const targetClipRz = st.clip.rz + floatRot;

      smoothClip.x += (targetClipX - smoothClip.x) * k;
      smoothClip.y += (targetClipY - smoothClip.y) * k;
      smoothClip.z += (targetClipZ - smoothClip.z) * k;
      smoothClip.rx += (targetClipRx - smoothClip.rx) * k;
      smoothClip.ry += (targetClipRy - smoothClip.ry) * k;
      smoothClip.rz += (targetClipRz - smoothClip.rz) * k;
      smoothClip.opacity += (st.clip.opacity - smoothClip.opacity) * 0.28;

      clipboardPivot.visible = clipboardLoaded && smoothClip.opacity > 0.01;
      clipboardPivot.position.set(smoothClip.x, smoothClip.y, smoothClip.z);
      clipboardPivot.rotation.set(smoothClip.rx, smoothClip.ry, smoothClip.rz);
      clipboardPivot.updateMatrixWorld(true);

      const clipFade = smoothClip.opacity < 0.995;
      clipboardMaterials.forEach((m) => {
        m.transparent = clipFade;
        m.opacity = smoothClip.opacity;
      });

      const clipProx = Math.max(0, 1 - Math.max(0, smoothClip.z) / 2.2);
      clipShadow.visible = clipboardPivot.visible && smoothClip.opacity > 0.05;
      clipShadow.position.set(smoothClip.x + 0.18, smoothClip.y - 0.22, smoothClip.z - 0.34);
      clipShadow.rotation.z = smoothClip.rz;
      clipShadow.scale.setScalar(responsiveScale * (1 + Math.max(0, smoothClip.z) * 0.15));
      clipShadowMat.opacity = smoothClip.opacity * clipProx * 0.92;

      clipDeskShadowPlane.visible = clipboardPivot.visible && smoothClip.opacity > 0.05;
      clipDeskShadowPlane.position.set(smoothClip.x, smoothClip.y, smoothClip.z - 0.32);
      clipDeskShadowMat.opacity = smoothClip.opacity * clipProx * 0.48;

      // Sync HTML/SVG paper & scanning overlay to exact 3D clipboard front paper plane
      if (overlayRef && overlayRef.current) {
        const ch = container.clientHeight || window.innerHeight;
        const focalPx = (ch / 2) / Math.tan(THREE.MathUtils.degToRad(SCENE_FOV / 2));
        const pxPerUnit = focalPx / SCENE_CAMERA_Z;
        const paperCenterWorld = tmpLocal
          .set(paperInfo.cx, paperInfo.cy, paperInfo.frontZ)
          .applyMatrix4(clipboardPivot.matrixWorld);

        const el = overlayRef.current;
        el.style.opacity = String(Math.min(1, Math.max(0, smoothClip.opacity)));
        el.style.transform = `translate3d(-50%, -50%, 0) perspective(${focalPx.toFixed(1)}px) translate3d(${(
          paperCenterWorld.x * pxPerUnit
        ).toFixed(2)}px, ${(-paperCenterWorld.y * pxPerUnit).toFixed(2)}px, ${(
          paperCenterWorld.z * pxPerUnit
        ).toFixed(2)}px) rotateY(${smoothClip.ry.toFixed(4)}rad) rotateX(${(-smoothClip.rx).toFixed(
          4
        )}rad) rotateZ(${(-smoothClip.rz).toFixed(4)}rad)`;
      }

      // Compute 3D Pen Nib target
      let targetPenX = st.pen.x;
      let targetPenY = st.pen.y;
      let targetPenZ = st.pen.z;
      let targetPenRx = st.pen.rx;
      let targetPenRy = st.pen.ry;
      let targetPenRz = st.pen.rz;

      if (attachMix > 0 && clipboardLoaded) {
        const writeAreaWidth = paperInfo.width * 0.84;
        const writeAreaHeight = writeAreaWidth * (195 / 480);
        const writeCenterX = paperInfo.cx;
        const writeCenterY = paperInfo.cy - paperInfo.height * 0.02;

        const lx = writeCenterX + (st.pen.u - 0.5) * writeAreaWidth;
        const ly = writeCenterY + (0.5 - st.pen.v) * writeAreaHeight;
        const lz = paperInfo.frontZ + (st.pen.lift || 0);

        const worldNib = tmpLocal.set(lx, ly, lz).applyMatrix4(clipboardPivot.matrixWorld);
        targetPenX = st.pen.x * (1 - attachMix) + worldNib.x * attachMix;
        targetPenY = st.pen.y * (1 - attachMix) + worldNib.y * attachMix;
        targetPenZ = st.pen.z * (1 - attachMix) + worldNib.z * attachMix;

        targetPenRx += smoothClip.rx * 0.65 * attachMix;
        targetPenRy += smoothClip.ry * 0.65 * attachMix;
        targetPenRz += smoothClip.rz * attachMix;
      }

      smoothPen.x += (targetPenX - smoothPen.x) * k;
      smoothPen.y += (targetPenY - smoothPen.y) * k;
      smoothPen.z += (targetPenZ - smoothPen.z) * k;
      smoothPen.rx += (targetPenRx - smoothPen.rx) * k;
      smoothPen.ry += (targetPenRy - smoothPen.ry) * k;
      smoothPen.rz += (targetPenRz - smoothPen.rz) * k;
      smoothPen.opacity += (st.pen.opacity - smoothPen.opacity) * 0.34;

      penNibAnchor.visible = penLoaded && smoothPen.opacity > 0.01;
      penNibAnchor.position.set(smoothPen.x, smoothPen.y, smoothPen.z);
      penPivot.rotation.set(smoothPen.rx, smoothPen.ry, smoothPen.rz);

      const penFade = smoothPen.opacity < 0.995;
      penMaterials.forEach((m) => {
        m.transparent = penFade;
        m.opacity = smoothPen.opacity;
      });

      if (penNibAnchor.visible && clipboardPivot.visible) {
        const heightAbovePaper =
          attachMix > 0.5
            ? Math.max(0, st.pen.lift || 0)
            : Math.max(0, smoothPen.z - smoothClip.z - paperInfo.frontZ * responsiveScale);
        const penProx = Math.max(0, 1 - heightAbovePaper / 0.9);
        const nibProx = Math.max(0, 1 - heightAbovePaper / 0.45);
        const shadowPlaneZ = smoothClip.z + paperInfo.frontZ * responsiveScale + 0.008;

        // Sync real directional shadow-catching plane to the 3D clipboard paper plane
        const paperPlaneWorld = tmpLocal
          .set(paperInfo.cx, paperInfo.cy, paperInfo.frontZ + 0.002)
          .applyMatrix4(clipboardPivot.matrixWorld);
        penPaperShadowPlane.visible = true;
        penPaperShadowPlane.position.copy(paperPlaneWorld);
        penPaperShadowPlane.quaternion.copy(clipboardPivot.quaternion);
        penPaperShadowPlane.scale.set(
          paperInfo.width * responsiveScale,
          paperInfo.height * responsiveScale,
          1
        );
        penPaperShadowMat.opacity = smoothPen.opacity * smoothClip.opacity * 0.38;

        // Subtle soft secondary barrel spread aligned with key light direction (from upper-left)
        penShadow.visible = penProx > 0.04;
        penShadow.position.set(smoothPen.x + 0.26, smoothPen.y - 0.18, shadowPlaneZ);
        penShadow.rotation.set(smoothClip.rx, smoothClip.ry, smoothPen.rz + 1.05);
        penShadow.scale.setScalar(responsiveScale * (1 + heightAbovePaper * 0.45));
        penShadowMat.opacity = smoothPen.opacity * penProx * smoothClip.opacity * 0.28;

        // Crisp pinpoint contact shadow directly underneath the nib tip
        nibShadow.visible = nibProx > 0.04;
        nibShadow.position.set(smoothPen.x + 0.018, smoothPen.y - 0.014, shadowPlaneZ + 0.001);
        nibShadow.rotation.set(smoothClip.rx, smoothClip.ry, smoothClip.rz);
        nibShadow.scale.setScalar(responsiveScale * (1 + heightAbovePaper * 1.3));
        nibShadowMat.opacity = smoothPen.opacity * nibProx * smoothClip.opacity * 0.72;
      } else {
        penPaperShadowPlane.visible = false;
        penShadow.visible = false;
        nibShadow.visible = false;
      }

      clipCtx.renderer.render(clipScene, camera);
      penCtx.renderer.render(penScene, camera);
    };

    rafId = requestAnimationFrame(renderLoop);

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      disposeSceneResources(clipScene, clipDisposables, clipCtx);
      disposeSceneResources(penScene, penDisposables, penCtx);
    };
  }, [clipboardUrl, penUrl, sceneStateRef, overlayRef, onPaperMetrics]);

  return <div ref={hostRef} className="pen-3d-canvas-host-group" aria-hidden="true" />;
}
