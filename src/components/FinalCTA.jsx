import { ArrowUpRight } from 'lucide-react';

export function FinalCTA({ onOpenAuth }) {
  return (
    <section id="early-access" className="be-banner">
      <div className="be-flexbox">
        <a href="#footer-subscribe" className="be-text-wrap" aria-label="Discover PicMe-D early access">
          <span className="be-giant">Discover</span>
          <span className="be-giant" style={{ color: 'var(--sage)' }}>PicMe-D</span>
        </a>
        <button
          type="button"
          className="be-arrow-box"
          onClick={onOpenAuth}
          aria-label="Open PicMe-D Login or Sign Up"
        >
          <ArrowUpRight size={42} strokeWidth={2} className="be-arrow-svg" />
        </button>
      </div>
    </section>
  );
}
