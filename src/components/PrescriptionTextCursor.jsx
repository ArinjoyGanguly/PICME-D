import { useEffect, useRef, useState } from 'react';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function createRng(seedInit = 408213) {
  let seed = seedInit >>> 0;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/**
 * Generates an offscreen sheet densely packed with rough black-ink doctor
 * prescription handwriting: rushed cursive loops, variable nib pressure,
 * Rx shorthand, and clinic signature scribbles.
 */
function buildDoctorPrescriptionSheet(width, height, fontSize) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const rand = createRng(918273);
  const scale = Math.max(0.55, fontSize / 160);

  // Subtle off-white paper highlight underneath black ink so strokes pop sharply
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Faint clinic pad ruled lines inside the letters
  ctx.strokeStyle = 'rgba(24, 37, 56, 0.14)';
  ctx.lineWidth = Math.max(1, 1.1 * scale);
  const ruleGap = Math.max(18, 28 * scale);
  for (let y = ruleGap * 0.7; y < canvas.height; y += ruleGap) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Rough handwritten Rx tokens & shorthand scattered across rows
  const rxTokens = [
    'Rx',
    'Amox 500mg',
    '1-0-1',
    'p.c.',
    'q.h.s.',
    'Sig: i cap',
    'bid x7d',
    '#14',
    'Tab.',
    'Disp:',
    'po tid',
    'PRN',
    'Refill: 0',
  ];

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const drawRoughCursiveLine = (startX, baseY, maxW, lineScale) => {
    const segCount = Math.floor(26 + rand() * 24);
    const stepX = maxW / segCount;
    let x = startX;
    let y = baseY;

    ctx.strokeStyle = rand() > 0.2 ? '#05070e' : '#0d1322';
    ctx.lineWidth = Math.max(1.4, (2.1 + rand() * 1.9) * lineScale);
    ctx.beginPath();
    ctx.moveTo(x, y);

    for (let i = 0; i < segCount; i += 1) {
      const wordGap = rand() > 0.87;
      if (wordGap) {
        x += stepX * (1.1 + rand() * 0.8);
        y = baseY + (rand() - 0.5) * 4 * lineScale;
        ctx.moveTo(x, y);
        continue;
      }

      const spike = rand() > 0.76 ? -(10 + rand() * 14) : rand() > 0.82 ? 9 + rand() * 11 : (rand() - 0.5) * 9;
      const cx1 = x + stepX * (0.28 + rand() * 0.25);
      const cy1 = baseY + spike * lineScale;
      const nx = x + stepX * (0.72 + rand() * 0.45);
      const ny = baseY + (rand() - 0.5) * 6 * lineScale;

      ctx.quadraticCurveTo(cx1, cy1, nx, ny);

      // Occasional rushed cross-stroke or dot (t-bar / i-dot)
      if (rand() > 0.88) {
        const tx = nx - stepX * 0.3;
        const ty = baseY - (7 + rand() * 6) * lineScale;
        ctx.moveTo(tx - 5 * lineScale, ty);
        ctx.lineTo(tx + 7 * lineScale, ty - 1.5 * lineScale);
        ctx.moveTo(nx, ny);
      }

      x = nx;
      y = ny;
    }
    ctx.stroke();

    // Occasional hurried underline / doctor signature flourish
    if (rand() > 0.55) {
      ctx.beginPath();
      ctx.lineWidth = Math.max(1.1, 1.5 * lineScale);
      const uy = baseY + 7 * lineScale;
      ctx.moveTo(startX + maxW * 0.08, uy);
      ctx.quadraticCurveTo(
        startX + maxW * 0.48,
        uy + (rand() - 0.5) * 6 * lineScale,
        startX + maxW * (0.65 + rand() * 0.3),
        uy - 2 * lineScale
      );
      ctx.stroke();
    }
  };

  // Fill sheet with overlapping rows of rushed doctor scribble + handwritten Rx labels
  const rowGap = Math.max(15, 22 * scale);
  let tokenIdx = 0;
  for (let rowY = rowGap * 0.65; rowY < canvas.height + rowGap; rowY += rowGap) {
    const tilt = (rand() - 0.5) * 0.045;
    ctx.save();
    ctx.translate(canvas.width * 0.5, rowY);
    ctx.rotate(tilt);
    ctx.translate(-canvas.width * 0.5, -rowY);

    // Dense rushed cursive strokes across the row
    let cursorX = -20 * scale + rand() * 24 * scale;
    while (cursorX < canvas.width) {
      const segW = (75 + rand() * 110) * scale;
      drawRoughCursiveLine(cursorX, rowY, segW, scale);

      // Interleave rough handwritten Rx label
      if (rand() > 0.38) {
        const label = rxTokens[tokenIdx % rxTokens.length];
        tokenIdx += 1;
        const labelSize = Math.max(13, Math.round((18 + rand() * 11) * scale));
        ctx.save();
        ctx.translate(cursorX + segW * 0.15, rowY + (rand() - 0.5) * 5 * scale);
        ctx.rotate((rand() - 0.5) * 0.12);
        ctx.font = `italic 600 ${labelSize}px "Instrument Serif", Georgia, serif`;
        ctx.fillStyle = '#05070e';
        ctx.fillText(label, 0, 0);
        // Subtle second scratchy ink pass for rough nib texture
        ctx.globalAlpha = 0.45;
        ctx.fillText(label, 0.9, -0.6);
        ctx.restore();
      }

      cursorX += segW * (0.72 + rand() * 0.35);
    }
    ctx.restore();
  }

  return canvas;
}

export function PrescriptionTextCursor({
  text = 'PICME-D',
  className = 'hero-giant-title',
  titleRef,
  size = 80,
  inertia = 0.5,
  turbulence = 0.5,
  fadeDelayMs = 1000,
  fadeDurationMs = 1500,
  clickPuff = true,
  intro = true,
  reducedMotion = false,
}) {
  const internalRef = useRef(null);
  const headingRef = titleRef || internalRef;
  const canvasRef = useRef(null);
  const [canvasReady, setCanvasReady] = useState(false);

  useEffect(() => {
    const heading = headingRef.current;
    const canvas = canvasRef.current;
    if (!heading || !canvas) return undefined;

    let raf = 0;
    let disposed = false;
    let last = performance.now();
    let clock = 0;

    // Offscreen canvases:
    // 1. maskCanvas: crisp PICME-D text silhouette
    // 2. rxSheetCanvas: dense rough black-ink doctor prescription handwriting
    // 3. trailCanvas: GhostCursor-like inertia + fading ink reveal mask
    // 4. liveInkCanvas: dynamic black-ink rushed cursive strokes drawn directly along cursor path
    const maskCanvas = document.createElement('canvas');
    const trailCanvas = document.createElement('canvas');
    const liveInkCanvas = document.createElement('canvas');
    const workCanvas = document.createElement('canvas');
    let rxSheetCanvas = document.createElement('canvas');

    const ctx = canvas.getContext('2d');
    const maskCtx = maskCanvas.getContext('2d');
    const trailCtx = trailCanvas.getContext('2d');
    const liveInkCtx = liveInkCanvas.getContext('2d');
    const workCtx = workCanvas.getContext('2d');

    if (!ctx || !maskCtx || !trailCtx || !liveInkCtx || !workCtx) return undefined;

    const view = {
      width: 1,
      height: 1,
      dpr: 1,
      fontSize: 160,
      glyphMask: null,
      glyphW: 0,
      glyphH: 0,
    };

    const pointer = { x: 0, y: 0, inside: false, moved: -1e9 };
    const ghost = { x: 0, y: 0, vx: 0, vy: 0, px: 0, py: 0, ready: false };
    const puffs = [];
    let presence = 0;
    let hasInk = false;
    let introLive = intro && !reducedMotion;
    let introStart = -1;
    let inkSeed = 0;

    const isPointOnText = (cx, cy) => {
      if (!view.glyphMask) return false;
      const pad = Math.max(10, Math.round(size * 0.16));
      const gx = Math.round(cx);
      const gy = Math.round(cy);
      if (gx < -pad || gy < -pad || gx >= view.glyphW + pad || gy >= view.glyphH + pad) {
        return false;
      }

      const sampleOffsets = [
        [0, 0],
        [-pad, 0],
        [pad, 0],
        [0, -pad],
        [0, pad],
        [-pad * 0.7, -pad * 0.7],
        [pad * 0.7, -pad * 0.7],
        [-pad * 0.7, pad * 0.7],
        [pad * 0.7, pad * 0.7],
      ];

      for (let i = 0; i < sampleOffsets.length; i += 1) {
        const sx = clamp(Math.round(gx + sampleOffsets[i][0]), 0, view.glyphW - 1);
        const sy = clamp(Math.round(gy + sampleOffsets[i][1]), 0, view.glyphH - 1);
        if (view.glyphMask[sy * view.glyphW + sx] > 28) {
          return true;
        }
      }
      return false;
    };

    const rebuildTextMask = () => {
      if (disposed) return;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      view.width = w;
      view.height = h;
      view.dpr = dpr;

      const cw = Math.max(1, Math.round(w * dpr));
      const ch = Math.max(1, Math.round(h * dpr));

      [canvas, maskCanvas, trailCanvas, liveInkCanvas, workCanvas].forEach((c) => {
        if (c.width !== cw || c.height !== ch) {
          c.width = cw;
          c.height = ch;
        }
      });

      const cs = getComputedStyle(heading);
      const fontSize = parseFloat(cs.fontSize) || 160;
      view.fontSize = fontSize;

      // Render crisp base PICME-D text onto maskCanvas at exact CSS typography
      maskCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      maskCtx.clearRect(0, 0, w, h);
      maskCtx.font = `${cs.fontWeight} ${fontSize}px ${cs.fontFamily}`;
      if ('letterSpacing' in maskCtx) maskCtx.letterSpacing = cs.letterSpacing;
      maskCtx.textAlign = 'center';
      maskCtx.textBaseline = 'alphabetic';
      maskCtx.fillStyle = '#f0f4ff';

      const metrics = maskCtx.measureText(text);
      const ascent = metrics.actualBoundingBoxAscent || fontSize * 0.71;
      const descent = metrics.actualBoundingBoxDescent || 0;
      const baselineY = h * 0.5 + (ascent - descent) * 0.5;
      maskCtx.fillText(text, w * 0.5, baselineY);

      // Build fast 1x CSS-pixel alpha lookup mask for strict text-only pointer hit testing
      const hitCanvas = document.createElement('canvas');
      hitCanvas.width = w;
      hitCanvas.height = h;
      const hitCtx = hitCanvas.getContext('2d');
      if (hitCtx) {
        hitCtx.drawImage(maskCanvas, 0, 0, w, h);
        const img = hitCtx.getImageData(0, 0, w, h).data;
        const alpha = new Uint8Array(w * h);
        for (let i = 0; i < w * h; i += 1) {
          alpha[i] = img[i * 4 + 3];
        }
        view.glyphMask = alpha;
        view.glyphW = w;
        view.glyphH = h;
      }

      rxSheetCanvas = buildDoctorPrescriptionSheet(cw, ch, fontSize * dpr);
      setCanvasReady(true);
      drawFrame();
    };

    const stampBrush = (targetCtx, x, y, radius, alpha) => {
      const grad = targetCtx.createRadialGradient(x, y, radius * 0.12, x, y, radius);
      grad.addColorStop(0, `rgba(255, 255, 255, ${alpha})`);
      grad.addColorStop(0.58, `rgba(255, 255, 255, ${alpha * 0.68})`);
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      targetCtx.fillStyle = grad;
      targetCtx.beginPath();
      targetCtx.arc(x, y, radius, 0, Math.PI * 2);
      targetCtx.fill();
    };

    const drawLiveDoctorStroke = (fromX, fromY, toX, toY, speed) => {
      const dist = Math.hypot(toX - fromX, toY - fromY);
      if (dist < 0.8) return;

      const steps = Math.max(1, Math.min(14, Math.ceil(dist / 5)));
      const penSize = Math.max(1.4, (3.2 - clamp(speed / 1200, 0, 1.5)) * (view.fontSize / 165));

      liveInkCtx.save();
      liveInkCtx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
      liveInkCtx.strokeStyle = '#05070e';
      liveInkCtx.lineCap = 'round';
      liveInkCtx.lineJoin = 'round';
      liveInkCtx.lineWidth = penSize;

      // Rushed cursive jagged prescription squiggle along the cursor path
      const nx = -(toY - fromY) / dist;
      const ny = (toX - fromX) / dist;
      liveInkCtx.beginPath();
      liveInkCtx.moveTo(fromX, fromY);
      for (let i = 1; i <= steps; i += 1) {
        const t = i / steps;
        inkSeed += 0.85;
        const amp = (4 + turbulence * 10) * Math.sin(inkSeed * 2.3) + (Math.cos(inkSeed * 5.7) * 3.5);
        const px = fromX + (toX - fromX) * t + nx * amp;
        const py = fromY + (toY - fromY) * t + ny * amp;
        liveInkCtx.lineTo(px, py);
      }
      liveInkCtx.stroke();

      // Secondary rapid cursive underline / clinic loop accent
      if (dist > 7) {
        liveInkCtx.lineWidth = Math.max(1, penSize * 0.58);
        liveInkCtx.globalAlpha = 0.65;
        liveInkCtx.beginPath();
        const midX = (fromX + toX) * 0.5;
        const midY = (fromY + toY) * 0.5;
        const loopR = 6 + (Math.sin(inkSeed * 3.1) + 1) * 5;
        liveInkCtx.ellipse(
          midX + nx * 5,
          midY + ny * 5,
          loopR,
          loopR * 0.45,
          Math.atan2(toY - fromY, toX - fromX),
          0,
          Math.PI * 1.65
        );
        liveInkCtx.stroke();
      }
      liveInkCtx.restore();
    };

    const drawClickRxFlourish = (x, y) => {
      liveInkCtx.save();
      liveInkCtx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
      liveInkCtx.strokeStyle = '#05070e';
      liveInkCtx.fillStyle = '#05070e';
      liveInkCtx.lineCap = 'round';
      const sc = Math.max(0.7, view.fontSize / 160);

      // Quick doctor Rx circle + scribbled check stroke
      liveInkCtx.lineWidth = 2.2 * sc;
      liveInkCtx.beginPath();
      liveInkCtx.ellipse(x, y, 24 * sc, 15 * sc, -0.22, 0.15, Math.PI * 1.9);
      liveInkCtx.stroke();

      liveInkCtx.font = `italic 700 ${Math.round(24 * sc)}px "Instrument Serif", Georgia, serif`;
      liveInkCtx.fillText('Rx', x - 12 * sc, y + 8 * sc);
      liveInkCtx.restore();
    };

    const drawFrame = () => {
      const cw = canvas.width;
      const ch = canvas.height;
      if (!cw || !ch) return;

      // 1. Base crisp PICME-D text
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, cw, ch);
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(maskCanvas, 0, 0);

      if (!hasInk) return;

      // 2. Build revealed doctor-prescription sheet masked by the GhostCursor-style trail
      workCtx.setTransform(1, 0, 0, 1, 0, 0);
      workCtx.clearRect(0, 0, cw, ch);
      workCtx.globalCompositeOperation = 'source-over';
      workCtx.drawImage(trailCanvas, 0, 0);

      workCtx.globalCompositeOperation = 'source-in';
      workCtx.drawImage(rxSheetCanvas, 0, 0, cw, ch);

      // Add live cursor cursive black-ink strokes directly into the revealed mask
      workCtx.globalCompositeOperation = 'source-over';
      workCtx.drawImage(liveInkCanvas, 0, 0);

      // 3. Composite strictly ONTO the PICME-D letters ONLY (zero bleed onto background)
      ctx.globalCompositeOperation = 'source-atop';
      ctx.drawImage(workCanvas, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
    };

    const step = (now) => {
      raf = 0;
      if (disposed) return;

      const dt = clamp((now - last) / 1000 || 0, 0, 0.05);
      last = Math.max(last, now);
      clock += dt;

      if (introLive) {
        if (introStart < 0) introStart = now + 550;
        const t = (now - introStart) / 1500;
        if (t >= 0) {
          const e = t < 1 ? t * t * (3 - 2 * t) : 1;
          const x = view.width * (0.14 + 0.72 * e);
          const y = view.height * (0.5 + Math.sin(e * Math.PI * 2.2) * 0.06);
          if (!ghost.ready) {
            ghost.x = ghost.px = x;
            ghost.y = ghost.py = y;
            ghost.vx = ghost.vy = 0;
            ghost.ready = true;
          }
          pointer.x = x;
          pointer.y = y;
          pointer.inside = isPointOnText(x, y);
          if (pointer.inside) pointer.moved = now;
          if (t >= 1) {
            introLive = false;
            pointer.inside = false;
          }
        }
      }

      const idle = now - pointer.moved;
      const target = !ghost.ready
        ? 0
        : idle < fadeDelayMs
          ? 1
          : Math.max(0, 1 - (idle - fadeDelayMs) / Math.max(1, fadeDurationMs));
      presence += (target - presence) * (1 - Math.exp(-dt / (target > presence ? 0.1 : 0.14)));
      if (Math.abs(target - presence) < 0.002) presence = target;

      ghost.px = ghost.x;
      ghost.py = ghost.y;

      if (ghost.ready) {
        if (pointer.inside) {
          const stiffness = 520 * Math.pow(1 - clamp(inertia, 0, 0.99), 2) + 28;
          const damping = 2 * Math.sqrt(stiffness) * 0.92;
          const subSteps = Math.max(1, Math.ceil(dt / (1 / 240)));
          const h = dt / subSteps;
          for (let i = 0; i < subSteps; i += 1) {
            ghost.vx += (stiffness * (pointer.x - ghost.x) - damping * ghost.vx) * h;
            ghost.vy += (stiffness * (pointer.y - ghost.y) - damping * ghost.vy) * h;
            ghost.x += ghost.vx * h;
            ghost.y += ghost.vy * h;
          }
        } else {
          const glide = Math.pow(clamp(inertia, 0, 0.99), dt * 60);
          ghost.vx *= glide;
          ghost.vy *= glide;
          ghost.x += ghost.vx * dt;
          ghost.y += ghost.vy * dt;
        }
      }

      // Smooth fade decay on both trailCanvas and liveInkCanvas
      const decayFactor = Math.exp(-dt / Math.max(0.18, (fadeDurationMs / 1000) * 0.42));
      const keepAlpha = pointer.inside ? Math.max(0.92, decayFactor) : decayFactor;

      [trailCtx, liveInkCtx].forEach((tCtx) => {
        tCtx.save();
        tCtx.setTransform(1, 0, 0, 1, 0, 0);
        tCtx.globalCompositeOperation = 'destination-in';
        tCtx.fillStyle = `rgba(255, 255, 255, ${keepAlpha})`;
        tCtx.fillRect(0, 0, trailCanvas.width, trailCanvas.height);
        tCtx.restore();
      });

      // Stamp GhostCursor-like trail & draw live black-ink doctor scribble when pointing on text
      const brushRadius = Math.max(24, size * 0.62 * (view.fontSize / 160));
      if (ghost.ready && (pointer.inside || presence > 0.03)) {
        const dx = ghost.x - ghost.px;
        const dy = ghost.y - ghost.py;
        const moveDist = Math.hypot(dx, dy);
        const speed = moveDist / Math.max(0.004, dt);

        if (pointer.inside) {
          trailCtx.save();
          trailCtx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
          const stamps = Math.max(1, Math.min(12, Math.ceil(moveDist / (brushRadius * 0.28))));
          for (let i = 0; i <= stamps; i += 1) {
            const t = i / stamps;
            const sx = ghost.px + dx * t + Math.sin(clock * 6 + i) * turbulence * 3;
            const sy = ghost.py + dy * t + Math.cos(clock * 5 + i) * turbulence * 3;
            stampBrush(trailCtx, sx, sy, brushRadius, 0.72 * presence);
          }
          trailCtx.restore();

          drawLiveDoctorStroke(ghost.px, ghost.py, ghost.x, ghost.y, speed);
          hasInk = true;
        }
      }

      while (puffs.length > 0) {
        const p = puffs.shift();
        trailCtx.save();
        trailCtx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
        stampBrush(trailCtx, p.x, p.y, brushRadius * 1.45, 0.95);
        trailCtx.restore();
        drawClickRxFlourish(p.x, p.y);
        hasInk = true;
      }

      drawFrame();

      const stillActive = introLive || pointer.inside || target > 0.005 || presence > 0.005;
      if (stillActive) {
        raf = requestAnimationFrame(step);
      } else {
        // Clear residual low-alpha ink once fully faded
        trailCtx.setTransform(1, 0, 0, 1, 0, 0);
        trailCtx.clearRect(0, 0, trailCanvas.width, trailCanvas.height);
        liveInkCtx.setTransform(1, 0, 0, 1, 0, 0);
        liveInkCtx.clearRect(0, 0, liveInkCanvas.width, liveInkCanvas.height);
        hasInk = false;
        drawFrame();
      }
    };

    const wake = () => {
      if (raf || disposed) return;
      last = performance.now();
      raf = requestAnimationFrame(step);
    };

    const locate = (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      return { x, y, onText: isPointOnText(x, y) };
    };

    const isIntroVisible = () => {
      const parent = heading.parentElement;
      return !parent || parseFloat(getComputedStyle(parent).opacity) > 0.12;
    };

    const onPointerMove = (event) => {
      if (!isIntroVisible()) {
        if (pointer.inside) {
          pointer.inside = false;
          wake();
        }
        return;
      }
      const spot = locate(event);
      if (spot.onText) {
        introLive = false;
        if (!pointer.inside && (!ghost.ready || presence < 0.05)) {
          ghost.x = ghost.px = spot.x;
          ghost.y = ghost.py = spot.y;
          ghost.vx = ghost.vy = 0;
          ghost.ready = true;
        }
        pointer.x = spot.x;
        pointer.y = spot.y;
        pointer.inside = true;
        pointer.moved = performance.now();
        wake();
      } else if (pointer.inside) {
        pointer.inside = false;
        wake();
      }
    };

    const onPointerDown = (event) => {
      if (!clickPuff || !isIntroVisible()) return;
      const spot = locate(event);
      if (!spot.onText) return;
      onPointerMove(event);
      puffs.push({ x: spot.x, y: spot.y });
      wake();
    };

    const onPointerLeave = () => {
      if (pointer.inside) {
        pointer.inside = false;
        wake();
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.documentElement.addEventListener('pointerleave', onPointerLeave);

    const resizeObserver = new ResizeObserver(rebuildTextMask);
    resizeObserver.observe(heading);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(rebuildTextMask);
    }

    rebuildTextMask();
    if (introLive) wake();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [text, headingRef, size, inertia, turbulence, fadeDelayMs, fadeDurationMs, clickPuff, intro, reducedMotion]);

  return (
    <h1
      ref={headingRef}
      className={`${className} ${canvasReady ? 'hero-giant-title--canvas-active' : ''}`.trim()}
    >
      {text.toLowerCase()}
      <canvas ref={canvasRef} className="rx-text-cursor-canvas" aria-hidden="true" />
    </h1>
  );
}
