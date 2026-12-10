import { ArrowUpRight } from 'lucide-react';

const LINKS = [
  { href: '#top', label: 'Transformation' },
  { href: '#problem', label: 'The Problem' },
  { href: '#solution', label: 'Schedule Card' },
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#features', label: 'Capabilities' },
];

export function MobileMenu({ open, onClose }) {
  return (
    <div className={`pm-mobile-menu ${open ? 'is-open' : ''}`} aria-hidden={!open}>
      <nav className="pm-mobile-links" aria-label="Mobile navigation">
        {LINKS.map((item) => (
          <a key={item.href} href={item.href} className="pm-mobile-link" onClick={onClose}>
            {item.label}
          </a>
        ))}
      </nav>

      <a href="#early-access" className="pm-mobile-book" onClick={onClose}>
        <span>Discover PicMe-D</span>
        <ArrowUpRight size={18} strokeWidth={2} />
      </a>

      <div className="pm-mobile-footer-meta">
        <div>
          <strong>PICME-D</strong>
          <div>From confusing handwriting to complete clarity.</div>
        </div>
        <div>
          <strong>NOTICE</strong>
          <div>Illustrative demo only · Not medical advice.</div>
        </div>
      </div>
    </div>
  );
}
