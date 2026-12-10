import { ArrowUpRight, FileSearch, Layers, Pill, ShieldCheck } from 'lucide-react';
import { FEATURES } from '../data/picmedData';

const FEATURE_ICONS = [FileSearch, Layers, Pill, ShieldCheck];

export function FeaturesSection() {
  const handlePointerMove = (e) => {
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    card.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <section id="features" className="features-band">
      <div className="features-ambient" aria-hidden="true">
        <span className="features-glow features-glow--left" />
        <span className="features-glow features-glow--right" />
      </div>

      <div className="wrapper-nr">
        <div className="headline-row reveal-block">
          <h2 className="h2-editorial">
            Core <em>Capabilities</em>
          </h2>
          <span className="features-kicker-pill">
            Prescription understanding · Organization · Clarity
          </span>
        </div>

        <div className="press-list">
          {FEATURES.map((feat, idx) => {
            const Icon = FEATURE_ICONS[idx] || FileSearch;
            return (
              <article
                key={feat.id}
                className="press-row reveal-block"
                onPointerMove={handlePointerMove}
              >
                <div className="press-row-top">
                  <span className="press-row-eyebrow">
                    {feat.id} · {feat.eyebrow}
                  </span>
                  <div className="press-row-actions">
                    <span className="press-row-icon" aria-hidden="true">
                      <Icon size={16} strokeWidth={1.75} />
                    </span>
                    <span className="press-row-arrow" aria-hidden="true">
                      <ArrowUpRight size={15} strokeWidth={2} />
                    </span>
                  </div>
                </div>

                <div>
                  <h3 className="press-row-title">{feat.title}</h3>
                  <p className="press-row-desc">{feat.description}</p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
