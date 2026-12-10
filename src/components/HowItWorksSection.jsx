import { Camera, FileText, CalendarCheck } from 'lucide-react';
import { HOW_IT_WORKS_STEPS } from '../data/picmedData';

const ICONS = [Camera, FileText, CalendarCheck];

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="dark-band">
      <div className="wrapper-nr">
        <div className="headline-row reveal-block">
          <h2 className="h2-editorial">
            How it <em>works</em>
          </h2>
          <span className="view-link" style={{ borderBottom: 'none', opacity: 0.68 }}>
            3 Steps · Capture → Understand → Follow
          </span>
        </div>

        <div className="steps-glass-stage">
          <div className="glass-backdrop-shapes" aria-hidden="true">
            <span className="glass-orb glass-orb--sphere-tl" />
            <span className="glass-orb glass-orb--glow-mid" />
            <span className="glass-orb glass-orb--disc-bl" />
            <span className="glass-orb glass-orb--sphere-tr" />
          </div>

          <div className="steps-grid reveal-stagger-grid">
            {HOW_IT_WORKS_STEPS.map((step, idx) => {
              const Icon = ICONS[idx] || Camera;
              return (
                <article key={step.number} className="step-card reveal-stagger">
                  <div>
                    <div className="step-top">
                      <span className="step-number">{step.number}</span>
                      <span className="step-icon" aria-hidden="true">
                        <Icon size={17} strokeWidth={1.7} />
                      </span>
                    </div>
                    <h3 className="step-title">{step.title}</h3>
                    <p className="step-summary">{step.summary}</p>
                  </div>
                  <div className="step-foot">{step.detail}</div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
