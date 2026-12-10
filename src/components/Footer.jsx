import { useState } from 'react';

export function Footer() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitted(true);
    setEmail('');
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer id="footer-subscribe" className="pm-footer">
      <div className="footer-grid">
        <div>
          <div className="footer-title">Follow PicMe-D Updates</div>
          {submitted ? (
            <div style={{ fontSize: 12, color: 'var(--sage-light)', lineHeight: 1.5, padding: '12px 0' }}>
              THANK YOU. YOU ARE ON THE EARLY ACCESS PREVIEW LIST.
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ENTER E-MAIL ADDRESS"
                aria-label="Email address"
                className="footer-input"
              />
              <button type="submit" className="footer-submit">
                Submit
              </button>
            </form>
          )}
          <button type="button" className="back-to-top" onClick={scrollToTop}>
            Back to top
          </button>
        </div>

        <div className="footer-cols">
          <div>
            <div className="footer-title">Discover</div>
            <a href="#top" className="footer-link">Transformation</a>
            <a href="#problem" className="footer-link">The Problem</a>
            <a href="#solution" className="footer-link">Schedule Card</a>
            <a href="#how-it-works" className="footer-link">How It Works</a>
            <a href="#features" className="footer-link">Capabilities</a>
          </div>

          <div>
            <div className="footer-title">Product Scope</div>
            <span className="footer-link">Handwritten Rx Clarity</span>
            <span className="footer-link">Morning · Afternoon · Night</span>
            <span className="footer-link">Dosage & Tablet Totals</span>
            <span className="footer-link">Configurable Flow Video</span>
          </div>

          <div>
            <div className="footer-title">Notice</div>
            <span className="footer-link">Illustrative Demo Only</span>
            <span className="footer-link">Not Medical Advice</span>
            <span className="footer-link">Confirm With Pharmacist</span>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} PICME-D — FROM CONFUSING HANDWRITING TO COMPLETE CLARITY</span>
      </div>
    </footer>
  );
}
