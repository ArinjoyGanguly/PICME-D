import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowUpRight } from 'lucide-react';
import { SHORTHAND_DECODER } from '../data/picmedData';
import { PillExplosion3D } from './PillExplosion3D';

export function ProblemSection() {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const meaningRefs = useRef([]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const el = meaningRefs.current[selectedIndex];
    if (prefersReduced || !el) return;

    gsap.fromTo(
      el,
      { y: 5, opacity: 0.55 },
      { y: 0, opacity: 1, duration: 0.32, ease: 'power2.out', overwrite: true }
    );
  }, [selectedIndex]);

  return (
    <section id="problem" className="dark-band">
      <div className="wrapper-nr">
        <div className="headline-row reveal-block">
          <h2 className="h2-editorial">
            The <em>Problem</em>
          </h2>
          <a href="#solution" className="view-link">
            <span>See organized card</span>
            <ArrowUpRight size={13} strokeWidth={2} />
          </a>
        </div>

        <div className="specimen-grid reveal-stagger-grid">
          {SHORTHAND_DECODER.map((item, idx) => {
            const active = selectedIndex === idx;
            return (
              <article
                key={item.raw}
                tabIndex={0}
                className={`specimen-card reveal-stagger ${active ? 'is-active' : ''}`}
                onClick={() => setSelectedIndex(idx)}
                onMouseEnter={() => setSelectedIndex(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedIndex(idx);
                  }
                }}
              >
                <div className="specimen-paper-box">
                  <span className="specimen-tag">{item.tag}</span>
                  <div className="specimen-raw-ink">{item.raw}</div>
                </div>
                <div className="specimen-body">
                  <div
                    ref={(el) => {
                      meaningRefs.current[idx] = el;
                    }}
                    className="specimen-meaning"
                  >
                    {item.meaning}
                  </div>
                  <div className="specimen-btn">
                    <span>Decoded meaning</span>
                    <ArrowUpRight size={13} strokeWidth={2} className="specimen-arrow-icon" />
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <div className="about-statement-stage">
          <div className="about-statement-block reveal-block">
            <div className="about-large-lead">
              From confusing handwriting to complete clarity. Handwritten prescriptions were built for
              clinical speed, leaving patients to decipher abbreviations, timing, and tablet totals
              on their own.
            </div>
            <div className="about-two-col">
              <p style={{ margin: 0 }}>
                Rushed cursive, Latin shorthand like <em>p.c.</em> or <em>q.h.s.</em>, and numeric
                patterns like <em>1-0-1</em> create hesitation right when consistency matters most.
              </p>
              <p style={{ margin: 0 }}>
                PicMe-D keeps the doctor’s intent intact while translating every line into calm,
                scannable daily moments anyone in the household can follow.
              </p>
            </div>
          </div>

          <div className="about-pill-stage" aria-hidden="true">
            <PillExplosion3D />
          </div>
        </div>
      </div>
    </section>
  );
}
