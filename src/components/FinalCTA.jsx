import { ArrowUpRight } from 'lucide-react';

export function FinalCTA() {
  return (
    <section id="early-access" className="be-banner">
      <a href="#footer-subscribe" className="be-flexbox" aria-label="Discover PicMe-D early access">
        <div className="be-text-wrap">
          <span className="be-giant">Discover</span>
          <span className="be-giant" style={{ color: 'var(--sage)' }}>PicMe-D</span>
        </div>
        <div className="be-arrow-box" aria-hidden="true">
          <ArrowUpRight size={42} strokeWidth={2} className="be-arrow-svg" />
        </div>
      </a>
    </section>
  );
}
