import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown } from 'lucide-react';
import { PRESCRIPTION_VIDEO_URL } from '../config/media';
import { DEMO_PRESCRIPTIONS } from '../data/picmedData';
import { DigitalPrescriptionCard } from './DigitalPrescriptionCard';
import { ClipboardAndPen3D } from './ClipboardAndPen3D';
import { PrescriptionTextCursor } from './PrescriptionTextCursor';
import { HeroPillStream3D } from './HeroPillStream3D';

gsap.registerPlugin(ScrollTrigger);

const STAGES = [
  { id: 'paper', label: '01 Paper' },
  { id: 'pen', label: '02 Pen' },
  { id: 'ink', label: '03 Ink' },
  { id: 'scan', label: '04 Scan' },
  { id: 'card', label: '05 Clarity' },
];

export function HeroTransformation() {
  const sectionRef = useRef(null);
  const pinRef = useRef(null);
  const videoRef = useRef(null);
  const introRef = useRef(null);
  const bottleBurstRef = useRef(null);
  const giantTitleRef = useRef(null);
  const microCaptionRef = useRef(null);
  const keepScrollingRef = useRef(null);
  const vignetteRef = useRef(null);
  const progressBarRef = useRef(null);
  const ch2Ref = useRef(null);
  const ch3Ref = useRef(null);
  const ch4TitleRef = useRef(null);
  const overlayRef = useRef(null);
  const paperSurfaceSmoothRef = useRef(null);
  const svgRef = useRef(null);
  const scanFrameRef = useRef(null);
  const scanBeamRef = useRef(null);
  const scanStatusRef = useRef(null);
  const scanPctRef = useRef(null);
  const ocrBoxesRef = useRef([]);
  const cardRevealRef = useRef(null);
  const strokesRef = useRef([]);

  // Shared real-time 3D scene state (read inside Three.js RAF with zero React re-renders)
  const sceneStateRef = useRef({
    pointerWeight: 0,
    floatWeight: 0,
    dragAllowed: false,
    clip: { x: -7.5, y: 0.4, z: -3.2, rx: 0.25, ry: 0.58, rz: -0.22, opacity: 0 },
    pen: { attached: false, x: 7.5, y: 1.4, z: 2.2, rx: 0.6, ry: -1.4, rz: -1.1, u: 0, v: 0, lift: 0, opacity: 0 },
  });

  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );
  const [activeStage, setActiveStage] = useState(() => (reducedMotion ? 4 : 0));

  const useVideo = Boolean(PRESCRIPTION_VIDEO_URL) && !videoFailed;
  const heroPrescription = DEMO_PRESCRIPTIONS[0];

  const handlePaperMetrics = useCallback(({ widthPx, heightPx }) => {
    if (!overlayRef.current) return;
    overlayRef.current.style.width = `${widthPx.toFixed(1)}px`;
    overlayRef.current.style.height = `${heightPx.toFixed(1)}px`;
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // 1. Cinematic Opening Reveal
  useEffect(() => {
    if (reducedMotion) return undefined;

    const ctx = gsap.context(() => {
      const opening = gsap.timeline({ defaults: { ease: 'power3.out' } });

      opening.fromTo(
        giantTitleRef.current,
        { clipPath: 'inset(0% 0% 100% 0%)', y: 26, opacity: 0 },
        { clipPath: 'inset(0% 0% 0% 0%)', y: 0, opacity: 1, duration: 0.95, clearProps: 'clipPath' },
        0.06
      );

      opening.fromTo(
        [microCaptionRef.current, keepScrollingRef.current].filter(Boolean),
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.72, stagger: 0.14 },
        0.34
      );

      if (vignetteRef.current) {
        gsap.to(vignetteRef.current, {
          scale: 1.045,
          opacity: 0.85,
          duration: 14,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  // 2. Unified Two-Object 3D Storytelling ScrollTrigger Timeline
  useEffect(() => {
    if (reducedMotion) {
      setActiveStage(4);
      return undefined;
    }

    let rafId = null;
    let targetVideoTime = 0;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: '(min-width: 768px)',
          isMobile: '(max-width: 767px)',
        },
        (context) => {
          const { isDesktop } = context.conditions;
          const scrollEnd = isDesktop ? '+=420%' : '+=260%';

          const strokePaths = strokesRef.current.filter(Boolean);
          strokePaths.forEach((pathEl) => {
            const len = pathEl.getTotalLength();
            gsap.set(pathEl, { strokeDasharray: len, strokeDashoffset: len, opacity: 0, filter: 'blur(0px)' });
          });

          gsap.set(introRef.current, { opacity: 1, y: 0 });
          if (bottleBurstRef.current) gsap.set(bottleBurstRef.current, { opacity: 1, scale: 1, y: 0 });
          gsap.set(ch2Ref.current, { opacity: 0, y: 28 });
          gsap.set(ch3Ref.current, { opacity: 0, y: 28 });
          gsap.set(ch4TitleRef.current, { opacity: 0, y: 36 });
          gsap.set(cardRevealRef.current, { opacity: 0, scaleX: isDesktop ? 0.68 : 0.9, scaleY: 0.92, y: 0 });
          if (progressBarRef.current) gsap.set(progressBarRef.current, { scaleX: 0 });

          // Reset scan UI elements
          const ocrBoxes = ocrBoxesRef.current.filter(Boolean);
          gsap.set(scanFrameRef.current, { opacity: 0, scale: 0.98 });
          gsap.set(scanBeamRef.current, { top: '0%', opacity: 0 });
          gsap.set(scanStatusRef.current, { opacity: 0, y: 6 });
          gsap.set(ocrBoxes, { opacity: 0, scale: 0.97 });
          if (paperSurfaceSmoothRef.current) {
            gsap.set(paperSurfaceSmoothRef.current, { opacity: 0 });
          }

          // Prepare staggered digital card elements
          const cardEl = cardRevealRef.current;
          const cardTop = cardEl?.querySelector('.rx-anim-top');
          const cardHead = cardEl?.querySelector('.rx-anim-head');
          const cardSlots = cardEl ? Array.from(cardEl.querySelectorAll('.rx-anim-slot')) : [];
          const cardMetrics = cardEl ? Array.from(cardEl.querySelectorAll('.rx-anim-metric')) : [];
          const cardNote = cardEl?.querySelector('.rx-anim-note');

          gsap.set([cardTop, cardHead, ...cardSlots, ...cardMetrics, cardNote].filter(Boolean), {
            opacity: 0,
            y: 12,
          });
          if (cardSlots.length) gsap.set(cardSlots, { scale: 0.97 });

          if (!useVideo) {
            sceneStateRef.current = {
              pointerWeight: 0,
              floatWeight: 0,
              dragAllowed: false,
              clip: { x: -7.2, y: 0.35, z: -3.2, rx: 0.24, ry: 0.58, rz: -0.22, opacity: 0 },
              pen: { attached: false, x: 7.5, y: 1.4, z: 2.2, rx: 0.6, ry: -1.4, rz: -1.1, u: 0, v: 0, lift: 0, opacity: 0 },
            };
          }

          const syncVideoFrame = () => {
            rafId = null;
            const video = videoRef.current;
            if (!video || !video.duration || Number.isNaN(video.duration)) return;
            if (!video.seeking && Math.abs(video.currentTime - targetVideoTime) > 0.02) {
              video.currentTime = targetVideoTime;
            }
          };

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: sectionRef.current,
              pin: pinRef.current,
              start: 'top top',
              end: scrollEnd,
              scrub: 0.55,
              anticipatePin: 1,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                const p = self.progress;
                if (progressBarRef.current) gsap.set(progressBarRef.current, { scaleX: p });

                if (p < 0.22) setActiveStage(0);
                else if (p < 0.32) setActiveStage(1);
                else if (p < 0.65) setActiveStage(2);
                else if (p < 0.82) setActiveStage(3);
                else setActiveStage(4);

                if (useVideo && videoRef.current && videoReady && videoRef.current.duration) {
                  const videoProgress = Math.min(1, Math.max(0, p / 0.84));
                  targetVideoTime = videoProgress * videoRef.current.duration;
                  if (!rafId) rafId = requestAnimationFrame(syncVideoFrame);
                }
              },
            },
          });

          // Editorial chapter text cross-fades
          tl.to(introRef.current, { opacity: 0, y: -36, duration: 0.1, ease: 'power2.in' }, 0.06);
          if (bottleBurstRef.current) {
            tl.to(bottleBurstRef.current, { opacity: 0, scale: 0.9, y: -28, duration: 0.085, ease: 'power2.in' }, 0.03);
          }
          tl.to(ch2Ref.current, { opacity: 1, y: 0, duration: 0.1, ease: 'power2.out' }, 0.24)
            .to(ch2Ref.current, { opacity: 0, y: -24, duration: 0.09, ease: 'power2.in' }, 0.54)
            .to(ch3Ref.current, { opacity: 1, y: 0, duration: 0.1, ease: 'power2.out' }, 0.63)
            .to(ch3Ref.current, { opacity: 0, y: -24, duration: 0.08, ease: 'power2.in' }, 0.80)
            .to(ch4TitleRef.current, { opacity: 1, y: 0, duration: 0.14, ease: 'power2.out' }, 0.84);

          if (useVideo) {
            tl.to('.hero-video-shell', { scale: 0.94, opacity: 0.1, duration: 0.18, ease: 'power2.inOut' }, 0.80)
              .to(cardRevealRef.current, { opacity: 1, scale: 1, y: 0, duration: 0.16, ease: 'power2.out' }, 0.82);
          } else {
            // Helper: sample SVG path UV (0..1, 0..1) + tangent
            const getPathUV = (pathEl, progress) => {
              if (!pathEl) return { u: 0, v: 0, dx: 1, dy: 0 };
              const len = pathEl.getTotalLength();
              const dist = Math.min(1, Math.max(0, progress)) * len;
              const pt = pathEl.getPointAtLength(dist);
              const ptAhead = pathEl.getPointAtLength(Math.min(len, dist + 3.5));
              return {
                u: pt.x / 480,
                v: pt.y / 195,
                dx: ptAhead.x - pt.x,
                dy: ptAhead.y - pt.y,
              };
            };

            // Natural ~44deg forward writing pitch toward camera for convincing perspective foreshortening
            const writeRotX = 0.76;
            const writeRotY = -0.26;
            const writeRotZ = -0.52;

            // ---------------------------------------------------------
            // PHASE 1 (0% -> 12%): Clipboard enters diagonally from LEFT
            // ---------------------------------------------------------
            const clipEnter = { t: 0 };
            tl.to(
              clipEnter,
              {
                t: 1,
                duration: 0.12,
                ease: 'power3.out',
                onUpdate: () => {
                  const e = clipEnter.t;
                  const inv = 1 - e;
                  sceneStateRef.current.clip = {
                    x: -6.8 * inv,
                    y: 0.45 * inv - Math.sin(e * Math.PI) * 0.12,
                    z: -3.4 * Math.pow(inv, 1.4),
                    rx: 0.24 * inv,
                    ry: 0.56 * inv,
                    rz: -0.22 * inv + 0.025 * e,
                    opacity: Math.min(1, e * 2.8),
                  };
                  sceneStateRef.current.pointerWeight = 0;
                  sceneStateRef.current.floatWeight = 0;
                  sceneStateRef.current.dragAllowed = false;
                },
              },
              0.0
            );

            // ---------------------------------------------------------
            // PHASE 2 (12% -> 22%): Clipboard settles & responds to pointer
            // ---------------------------------------------------------
            const clipSettle = { t: 0 };
            tl.to(
              clipSettle,
              {
                t: 1,
                duration: 0.1,
                ease: 'sine.inOut',
                onUpdate: () => {
                  const s = clipSettle.t;
                  const mobileScrollTilt = !isDesktop ? Math.sin(s * Math.PI) * 0.08 : 0;
                  sceneStateRef.current.clip = {
                    x: 0,
                    y: 0,
                    z: 0,
                    rx: mobileScrollTilt,
                    ry: mobileScrollTilt * 0.6,
                    rz: 0.025 * (1 - s),
                    opacity: 1,
                  };
                  sceneStateRef.current.pointerWeight = 1;
                  sceneStateRef.current.floatWeight = 1;
                  sceneStateRef.current.dragAllowed = true;
                },
              },
              0.12
            );

            // ---------------------------------------------------------
            // PHASE 3 (22% -> 32%): Fountain pen enters from RIGHT side
            // ---------------------------------------------------------
            const penEnter = { t: 0 };
            tl.to(
              penEnter,
              {
                t: 1,
                duration: 0.1,
                ease: 'power3.out',
                onUpdate: () => {
                  const e = penEnter.t;
                  const inv = 1 - e;
                  const first = getPathUV(strokePaths[0], 0);
                  // Target local point on settled clipboard front plane
                  // Taper pointer tilt down gently as pen arrives to write
                  sceneStateRef.current.pointerWeight = Math.max(0.25, inv);
                  sceneStateRef.current.floatWeight = inv * 0.5;
                  sceneStateRef.current.dragAllowed = false;

                  // Smoothly approach Line 1 start from off-screen right and blend into worldNib
                  const startX = 5.4;
                  const startY = 1.45;
                  const attachMix = Math.min(1, Math.max(0, (e - 0.55) / 0.45));

                  sceneStateRef.current.pen = {
                    attached: e > 0.55,
                    attachMix,
                    x: startX * inv - 0.65 * e,
                    y: startY * inv + 0.22 * e + Math.sin(e * Math.PI) * 0.28,
                    z: 2.8 * Math.pow(inv, 1.5) + 0.14,
                    rx: -0.45 * inv + writeRotX * e,
                    ry: -1.45 * inv + writeRotY * e,
                    rz: -1.35 * inv + writeRotZ * e,
                    u: first.u,
                    v: first.v,
                    lift: 0.22 * Math.pow(inv, 1.3),
                    opacity: Math.min(1, e * 2.8),
                  };
                },
              },
              0.22
            );

            // ---------------------------------------------------------
            // PHASE 4 (32% -> 58%): Synchronized 3D Pen Writing on Clipboard
            // ---------------------------------------------------------
            const lineSegments = [
              { idx: 0, start: 0.32, dur: 0.062 },
              { idx: 1, start: 0.40, dur: 0.064 },
              { idx: 2, start: 0.482, dur: 0.042 },
              { idx: 3, start: 0.542, dur: 0.036 },
            ];

            lineSegments.forEach(({ idx, start, dur }, segPos) => {
              const pathEl = strokePaths[idx];
              if (!pathEl) return;

              // Natural pause, nib lift, and travel arc between separate lines
              if (segPos > 0) {
                const prevPath = strokePaths[lineSegments[segPos - 1].idx];
                const hopProxy = { t: 0 };
                tl.to(
                  hopProxy,
                  {
                    t: 1,
                    duration: 0.012,
                    ease: 'sine.inOut',
                    onUpdate: () => {
                      const prevEnd = getPathUV(prevPath, 1);
                      const nextStart = getPathUV(pathEl, 0);
                      const h = hopProxy.t;
                      const lift = Math.sin(h * Math.PI) * 0.24;
                      sceneStateRef.current.pen = {
                        attached: true,
                        attachMix: 1,
                        x: 0,
                        y: 0,
                        z: 0,
                        u: prevEnd.u + (nextStart.u - prevEnd.u) * h,
                        v: prevEnd.v + (nextStart.v - prevEnd.v) * h,
                        lift,
                        rx: writeRotX + lift * 0.18,
                        ry: writeRotY,
                        rz: writeRotZ - lift * 0.12,
                        opacity: 1,
                      };
                    },
                  },
                  start - 0.015
                );
              }

              const strokeProxy = { t: 0 };
              tl.to(pathEl, { opacity: 1, duration: 0.002 }, start - 0.001)
                .to(pathEl, { strokeDashoffset: 0, duration: dur, ease: 'none' }, start)
                .to(
                  strokeProxy,
                  {
                    t: 1,
                    duration: dur,
                    ease: 'none',
                    onUpdate: () => {
                      const uv = getPathUV(pathEl, strokeProxy.t);
                      const angle = Math.atan2(uv.dy, uv.dx);
                      const tangentTilt = Math.max(-0.14, Math.min(0.14, angle * 0.08));
                      const microWave = Math.sin(strokeProxy.t * Math.PI * 10);
                      sceneStateRef.current.pointerWeight = 0.22;
                      sceneStateRef.current.pen = {
                        attached: true,
                        attachMix: 1,
                        x: 0,
                        y: 0,
                        z: 0,
                        u: uv.u,
                        v: uv.v,
                        lift: 0,
                        rx: writeRotX + Math.cos(strokeProxy.t * Math.PI * 8) * 0.04,
                        ry: writeRotY + microWave * 0.07,
                        rz: writeRotZ + tangentTilt + microWave * 0.03,
                        opacity: 1,
                      };
                    },
                  },
                  start
                );
            });

            // ---------------------------------------------------------
            // PHASE 5 (58% -> 65%): Pen Lifts & Flies Out Towards Viewer
            // ---------------------------------------------------------
            const penExit = { t: 0 };
            tl.to(
              penExit,
              {
                t: 1,
                duration: 0.07,
                ease: 'none',
                onUpdate: () => {
                  const p = penExit.t;
                  const last = getPathUV(strokePaths[strokePaths.length - 1], 1);
                  const targetScaleX = isDesktop ? 2.15 : 1.25;
                  const baseX = (last.u - 0.5) * targetScaleX;
                  const baseY = (0.5 - last.v) * (targetScaleX * (195 / 480)) - 0.08;

                  if (p < 0.18) {
                    // Lift nib naturally off the paper
                    const k = p / 0.18;
                    const lift = 0.42 * (1 - Math.pow(1 - k, 2));
                    sceneStateRef.current.pen = {
                      attached: true,
                      attachMix: 1,
                      x: 0,
                      y: 0,
                      z: 0,
                      u: last.u,
                      v: last.v,
                      lift,
                      rx: writeRotX + 0.18 * k,
                      ry: writeRotY - 0.14 * k,
                      rz: writeRotZ + 0.12 * k,
                      opacity: 1,
                    };
                  } else if (p < 0.34) {
                    // Brief poised pause & angle pen towards the viewer
                    const k = (p - 0.18) / 0.16;
                    const easeK = 1 - Math.pow(1 - k, 2);
                    sceneStateRef.current.pen = {
                      attached: true,
                      attachMix: 1 - k,
                      x: baseX + 0.15 * easeK,
                      y: baseY + 0.08 * easeK,
                      z: 0.75 + 0.85 * easeK,
                      rx: writeRotX + 0.18 + 0.32 * easeK,
                      ry: writeRotY - 0.14 - 0.28 * easeK,
                      rz: writeRotZ + 0.12 + 0.26 * easeK,
                      u: last.u,
                      v: last.v,
                      lift: 0.42 + 0.25 * easeK,
                      opacity: 1,
                    };
                  } else {
                    // Accelerate directly towards the camera (+Z) so perspective enlarges it toward screen
                    const k = (p - 0.34) / 0.66;
                    const accel = Math.pow(k, 1.75);
                    sceneStateRef.current.pen = {
                      attached: false,
                      attachMix: 0,
                      x: baseX + 0.15 + 1.25 * accel,
                      y: baseY + 0.08 - 0.38 * accel,
                      z: 1.6 + 7.1 * accel,
                      rx: writeRotX + 0.5 + 0.28 * accel,
                      ry: writeRotY - 0.42 - 0.35 * accel,
                      rz: writeRotZ + 0.38 + 0.24 * accel,
                      u: last.u,
                      v: last.v,
                      lift: 0,
                      opacity: k > 0.90 ? Math.max(0, 1 - (k - 0.90) / 0.10) : 1,
                    };
                  }
                },
              },
              0.58
            );

            // ---------------------------------------------------------
            // PHASE 6 (65% -> 82%): Interactive Document Scanning Sequence
            // ---------------------------------------------------------
            const scanPctProxy = { pct: 0 };
            tl.to(scanFrameRef.current, { opacity: 1, scale: 1, duration: 0.03, ease: 'power2.out' }, 0.65)
              .to(scanStatusRef.current, { opacity: 1, y: 0, duration: 0.03, ease: 'power2.out' }, 0.655)
              .to(scanBeamRef.current, { opacity: 1, duration: 0.02 }, 0.665)
              .to(scanBeamRef.current, { top: '96%', duration: 0.125, ease: 'none' }, 0.675)
              .to(
                scanPctProxy,
                {
                  pct: 100,
                  duration: 0.125,
                  ease: 'none',
                  onUpdate: () => {
                    if (scanPctRef.current) {
                      scanPctRef.current.textContent = `${Math.round(scanPctProxy.pct)}%`;
                    }
                  },
                },
                0.675
              )
              .to(scanBeamRef.current, { opacity: 0, duration: 0.02 }, 0.80);

            // Brief OCR recognition highlights as beam passes each line
            ocrBoxes.forEach((boxEl, i) => {
              const boxAt = 0.695 + i * 0.023;
              tl.to(
                boxEl,
                {
                  opacity: 1,
                  scale: 1,
                  backgroundColor: 'rgba(93, 115, 96, 0.15)',
                  duration: 0.018,
                  ease: 'power2.out',
                },
                boxAt
              ).to(
                boxEl,
                {
                  opacity: 0.55,
                  backgroundColor: 'rgba(93, 115, 96, 0.07)',
                  duration: 0.024,
                  ease: 'power1.out',
                },
                boxAt + 0.048
              );
            });

            // Restrained pointer responsiveness during scanning
            const scanClipState = { t: 0 };
            tl.to(
              scanClipState,
              {
                t: 1,
                duration: 0.17,
                onUpdate: () => {
                  sceneStateRef.current.pointerWeight = 0.55;
                  sceneStateRef.current.floatWeight = 0.4;
                },
              },
              0.65
            );

            // ---------------------------------------------------------
            // PHASE 7 (82% -> 100%): Paper-to-Digital Card Transformation
            // ---------------------------------------------------------
            const morphClip = { t: 0 };
            tl.to(
              [scanFrameRef.current, scanStatusRef.current, ...ocrBoxes],
              { opacity: 0, duration: 0.035, ease: 'power1.in' },
              0.815
            )
              .to(
                strokePaths,
                { opacity: 0, filter: 'blur(2.5px)', duration: 0.05, stagger: 0.006, ease: 'power1.in' },
                0.82
              )
              .to(
                paperSurfaceSmoothRef.current,
                { opacity: 1, duration: 0.055, ease: 'power2.inOut' },
                0.825
              )
              .to(
                morphClip,
                {
                  t: 1,
                  duration: 0.06,
                  ease: 'power2.inOut',
                  onUpdate: () => {
                    const m = morphClip.t;
                    sceneStateRef.current.pointerWeight = 0;
                    sceneStateRef.current.floatWeight = 0;
                    sceneStateRef.current.clip = {
                      x: 0,
                      y: -0.06 * m,
                      z: -1.4 * m,
                      rx: 0,
                      ry: 0,
                      rz: 0,
                      opacity: Math.max(0, 1 - m * 1.15),
                    };
                  },
                },
                0.825
              )
              .to(cardRevealRef.current, { opacity: 1, scaleX: 1, scaleY: 1, y: 0, duration: 0.06, ease: 'power3.out' }, 0.855);
          }

          // Sequenced React digital schedule reveal inside card (86% -> 100%)
          if (cardTop) tl.to(cardTop, { opacity: 1, y: 0, duration: 0.035, ease: 'power2.out' }, 0.865);
          if (cardHead) tl.to(cardHead, { opacity: 1, y: 0, duration: 0.045, ease: 'power3.out' }, 0.875);
          if (cardSlots.length) {
            tl.to(
              cardSlots,
              { opacity: 1, y: 0, scale: 1, duration: 0.05, stagger: 0.016, ease: 'power2.out' },
              0.905
            );
          }
          if (cardMetrics.length) {
            tl.to(
              cardMetrics,
              { opacity: 1, y: 0, duration: 0.04, stagger: 0.014, ease: 'power2.out' },
              0.945
            );
          }
          if (cardNote) tl.to(cardNote, { opacity: 1, y: 0, duration: 0.035, ease: 'power2.out' }, 0.965);
        }
      );
    }, sectionRef);

    let resizeTimer = null;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => ScrollTrigger.refresh(), 160);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      clearTimeout(resizeTimer);
      if (rafId) cancelAnimationFrame(rafId);
      ctx.revert();
    };
  }, [reducedMotion, useVideo, videoReady]);

  const cardVisible = reducedMotion || activeStage >= 4;

  return (
    <section id="top" ref={sectionRef} className="home-int">
      <div ref={pinRef} className={`hero-pin-wrapper ${reducedMotion ? 'hero-pin-wrapper--reduced' : ''}`.trim()}>
        {/* Subtle atmospheric texture motion */}
        {!reducedMotion && (
          <video
            className="hero-ambient-fog"
            src="/assets/videos/video-3.mp4"
            autoPlay
            loop
            muted
            playsInline
            aria-hidden="true"
          />
        )}
        <div ref={vignetteRef} className="hero-vignette" aria-hidden="true" />

        {/* Chapter 1: Interactive diagonal 3D medicinal pill stream in background */}
        {!reducedMotion && (
          <div ref={bottleBurstRef} className="hero-bottle-burst-wrap" aria-hidden="true">
            <HeroPillStream3D />
          </div>
        )}

        {/* Chapter 1: Monolith-scale intro */}
        {!reducedMotion && (
          <div ref={introRef} className="hero-chapter-intro">
            <PrescriptionTextCursor
              text="PICME-D"
              titleRef={giantTitleRef}
              size={84}
              inertia={0.5}
              turbulence={0.5}
              fadeDelayMs={1000}
              fadeDurationMs={1500}
              clickPuff
              intro
              reducedMotion={reducedMotion}
            />
            <div className="hero-intro-bottom">
              <div ref={microCaptionRef} className="hero-micro-caption">
                PICME-D, Handwritten Prescription Clarity — From Confusing Ink to Organized Schedule
              </div>
              <div ref={keepScrollingRef} className="hero-keep-scrolling">
                <span>Keep scrolling</span>
                <ArrowDown size={13} strokeWidth={2} className="hero-scroll-arrow" />
              </div>
            </div>
          </div>
        )}

        {/* Chapter 2: Editorial statement */}
        {!reducedMotion && (
          <div ref={ch2Ref} className="hero-chapter-overlay" aria-hidden={activeStage !== 2}>
            <div className="hero-chapter-card-left">
              <div className="hero-tag">The Problem</div>
              <div className="hero-editorial-copy">
                Prescriptions were written for <em>clinic speed</em>—not for patients reading
                dosages at the kitchen table.
              </div>
            </div>
          </div>
        )}

        {/* Chapter 3: Shift editorial statement */}
        {!reducedMotion && (
          <div ref={ch3Ref} className="hero-chapter-overlay" aria-hidden={activeStage !== 3}>
            <div className="hero-chapter-card-right">
              <div className="hero-tag">The Shift</div>
              <div className="hero-editorial-copy">
                Every line of messy ink resolved into <em>morning, afternoon, and night</em> clarity.
              </div>
            </div>
          </div>
        )}

        {/* Chapter 4: Monolith-inspired giant stacked background display */}
        <div
          ref={ch4TitleRef}
          className="hero-chapter-finale-title"
          style={reducedMotion ? { opacity: 1 } : undefined}
          aria-hidden="true"
        >
          <h2 className="hero-finale-h2">
            from
            <br />
            messy ink
            <br />
            to clarity
          </h2>
        </div>

        {/* Shared 3D Clipboard & Fountain Pen Scene */}
        {!useVideo && !reducedMotion && (
          <ClipboardAndPen3D
            sceneStateRef={sceneStateRef}
            overlayRef={overlayRef}
            onPaperMetrics={handlePaperMetrics}
          />
        )}

        {/* Synced Paper Overlay (SVG Handwriting + Interactive Document Scanning UI) */}
        {useVideo ? (
          <div className="hero-desk-center">
            <div className="hero-video-shell">
              <video
                ref={videoRef}
                className="hero-flow-video"
                src={PRESCRIPTION_VIDEO_URL}
                muted
                playsInline
                preload="metadata"
                onLoadedMetadata={() => setVideoReady(true)}
                onError={() => setVideoFailed(true)}
              />
            </div>
          </div>
        ) : (
          !reducedMotion && (
            <div ref={overlayRef} className="rx-paper-overlay" aria-hidden={cardVisible}>
              <div ref={paperSurfaceSmoothRef} className="rx-paper-smooth-veil" />

              {/* Exact existing SVG handwriting paths synced to 3D fountain pen nib */}
              <div className="rx-overlay-ruled">
                <svg
                  ref={svgRef}
                  viewBox="0 0 480 195"
                  className="rx-handwriting-svg"
                  role="img"
                  aria-label="Handwritten prescription note turning into an organized digital medicine card"
                >
                  <path
                    ref={(el) => { strokesRef.current[0] = el; }}
                    className="hw-stroke"
                    strokeWidth="2.5"
                    d="M 12 38 C 20 8, 30 12, 33 38 C 36 28, 44 22, 51 35 C 55 24, 64 25, 68 36 C 75 27, 84 26, 89 35 C 97 26, 108 36, 120 29 C 128 24, 134 36, 144 35 C 154 34, 160 20, 170 21 C 178 22, 178 36, 167 36 C 175 28, 185 21, 194 21 C 203 21, 204 36, 194 36 C 204 28, 214 23, 216 35 C 225 25, 234 27, 234 42 C 234 49, 222 49, 225 41 C 232 33, 254 27, 274 31 C 288 34, 304 26, 324 31"
                  />
                  <path
                    ref={(el) => { strokesRef.current[1] = el; }}
                    className="hw-stroke"
                    strokeWidth="2.3"
                    d="M 16 76 C 10 72, 10 87, 21 87 C 29 87, 28 73, 19 77 C 28 77, 36 79, 36 87 C 44 80, 52 76, 52 88 C 66 80, 82 70, 87 86 C 96 79, 114 79, 124 79 C 134 71, 145 70, 146 87 C 135 87, 135 71, 145 71 C 156 79, 176 79, 188 79 C 198 70, 206 68, 209 86 C 222 86, 232 73, 232 88 C 232 74, 241 72, 240 82 C 250 83, 260 75, 264 84 C 276 74, 290 85, 294 73 C 284 85, 296 86, 314 70 L 330 69 L 320 88 C 330 87, 344 66, 346 87 C 338 86, 337 76, 346 77"
                  />
                  <path
                    ref={(el) => { strokesRef.current[2] = el; }}
                    className="hw-stroke"
                    strokeWidth="2.2"
                    d="M 16 118 L 12 137 M 25 118 L 21 137 M 9 124 L 30 124 M 8 131 L 29 131 M 44 118 L 46 136 M 60 117 L 57 128 L 71 128 M 69 117 L 69 137 M 90 116 L 90 136 M 84 124 L 98 123 C 106 125, 108 134, 116 131 C 122 128, 125 117, 129 117 L 129 134 C 136 135, 143 127, 148 132 C 156 128, 166 125, 178 130"
                  />
                  <path
                    ref={(el) => { strokesRef.current[3] = el; }}
                    className="hw-stroke"
                    strokeWidth="2.0"
                    d="M 280 166 C 290 144, 304 148, 295 170 C 306 155, 320 156, 324 167 C 334 152, 348 168, 366 158 C 384 150, 404 166, 444 156"
                  />
                </svg>

                {/* Subtle OCR Recognition Bounding Boxes */}
                <div ref={(el) => { ocrBoxesRef.current[0] = el; }} className="ocr-box ocr-box--1">
                  <span className="ocr-tag">Amoxicillin 500mg</span>
                </div>
                <div ref={(el) => { ocrBoxesRef.current[1] = el; }} className="ocr-box ocr-box--2">
                  <span className="ocr-tag">1–0–1 · p.c. · 7d</span>
                </div>
                <div ref={(el) => { ocrBoxesRef.current[2] = el; }} className="ocr-box ocr-box--3">
                  <span className="ocr-tag">Qty: 14 capsules</span>
                </div>
              </div>

              {/* Restrained Document Scanning Frame + Corner Markers + Sage Beam */}
              <div ref={scanFrameRef} className="scan-doc-frame">
                <span className="scan-corner scan-corner--tl" />
                <span className="scan-corner scan-corner--tr" />
                <span className="scan-corner scan-corner--bl" />
                <span className="scan-corner scan-corner--br" />
                <div ref={scanBeamRef} className="scan-doc-beam" />
              </div>

              <div ref={scanStatusRef} className="scan-status-pill">
                <span className="scan-status-dot" />
                <span>Parsing Rx</span>
                <span ref={scanPctRef} className="scan-status-pct">0%</span>
              </div>
            </div>
          )
        )}

        {/* Final React Digital Prescription Card */}
        <div
          ref={cardRevealRef}
          className={`hero-card-reveal ${cardVisible ? 'is-active' : ''}`}
          style={reducedMotion ? { opacity: 1, position: 'relative' } : undefined}
        >
          <DigitalPrescriptionCard prescription={heroPrescription} />
        </div>

        {/* Bottom HUD + Scroll Progress Hairline */}
        <div className="hero-bottom-hud">
          <div className="hero-stage-pills" aria-label="Transformation stages">
            {STAGES.map((stage, idx) => (
              <div
                key={stage.id}
                className={`hero-stage-pill ${activeStage === idx ? 'is-active' : ''}`}
              >
                <span className="hero-stage-pill-dot" />
                <span>{stage.label}</span>
              </div>
            ))}
          </div>

          {!reducedMotion && (
            <div className="hero-progress-track" aria-hidden="true">
              <div ref={progressBarRef} className="hero-progress-fill" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
