import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { DEMO_PRESCRIPTIONS } from '../data/picmedData';
import { DigitalPrescriptionCard } from './DigitalPrescriptionCard';

export function SolutionSection() {
  const [activeId, setActiveId] = useState(DEMO_PRESCRIPTIONS[0].id);
  const rightStackRef = useRef(null);
  const didMountRef = useRef(false);
  const current = DEMO_PRESCRIPTIONS.find((p) => p.id === activeId) || DEMO_PRESCRIPTIONS[0];

  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !rightStackRef.current) return;

    const card = rightStackRef.current.querySelector('.rx-card');
    if (!card) return;
    gsap.fromTo(
      card,
      { y: 10, opacity: 0.4 },
      { y: 0, opacity: 1, duration: 0.42, ease: 'power2.out', overwrite: true }
    );
  }, [activeId]);

  return (
    <section id="solution" className="solution-band">
      <div className="wrapper-nr">
        <div className="solution-split">
          <div className="solution-left-sticky reveal-block">
            <h2 className="h2-editorial h2-editorial--dark">
              Paper slip to <em>organized routine.</em>
            </h2>
            <p className="solution-desc">
              Every prescription card cleanly structures the medicine name, morning, afternoon, and
              night dosages, pill count per day, treatment duration, and total tablet quantity.
            </p>

            <div className="solution-tabs" role="tablist" aria-label="Sample prescription schedules">
              {DEMO_PRESCRIPTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={item.id === activeId}
                  className={`solution-tab ${item.id === activeId ? 'is-active' : ''}`}
                  onClick={() => setActiveId(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div ref={rightStackRef} className="solution-right-stack reveal-block">
            <DigitalPrescriptionCard prescription={current} />
          </div>
        </div>
      </div>
    </section>
  );
}
