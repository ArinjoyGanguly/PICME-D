import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

export function Header({ menuOpen, onToggleMenu }) {
  const [hidden, setHidden] = useState(false);
  const [timeLabel, setTimeLabel] = useState('3:15 PM, ET');
  const [soundPlaying, setSoundPlaying] = useState(false);
  const audioRef = useRef(null);

  useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat('en-US', {
          timeZone: 'America/New_York',
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        }).format(new Date());
        setTimeLabel(`${formatted}, ET`);
      } catch {
        // Fallback already set
      }
    };
    updateClock();
    const timer = setInterval(updateClock, 15000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      if (menuOpen) {
        setHidden(false);
        return;
      }
      const y = window.scrollY;
      if (y <= 48) {
        setHidden(false);
      } else if (y > lastY + 6 && y > 110) {
        setHidden(true);
      } else if (y < lastY - 6) {
        setHidden(false);
      }
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [menuOpen]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const toggleSound = () => {
    if (!audioRef.current) {
      const audio = new Audio('/assets/audio/14-days.mp3');
      audio.preload = 'none';
      audio.loop = true;
      audio.volume = 0.38;
      audioRef.current = audio;
    }
    if (soundPlaying) {
      audioRef.current.pause();
      setSoundPlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => setSoundPlaying(true))
        .catch(() => setSoundPlaying(false));
    }
  };

  return (
    <header className={`pm-header ${hidden ? 'pm-header--hidden' : ''}`}>
      <div className="pm-header-flexbox">
        <div className="pm-header-left">
          <a href="#top" className="pm-logo-time" aria-label="PicMe-D Home">
            <span className="pm-logotype">PicMe-D</span>
            <span className="pm-time-location">
              <span>{timeLabel}</span>
              <span className="pm-blink-dot" aria-hidden="true" />
              <span>NYC</span>
            </span>
          </a>

          <button
            type="button"
            className={`pm-sound-btn ${soundPlaying ? 'is-playing' : ''}`}
            onClick={toggleSound}
            aria-label={soundPlaying ? 'Mute ambient sound' : 'Play ambient sound'}
          >
            <span className="pm-sound-bars" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </span>
            <span>SOUND: {soundPlaying ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        <nav className="pm-menu-grid" aria-label="Primary navigation">
          <a href="#problem" className="pm-h-link">Problem</a>
          <a href="#solution" className="pm-h-link">Schedule Card</a>
          <a href="#early-access" className="pm-h-link">
            <span>Discover PicMe-D</span>
            <ArrowUpRight size={12} strokeWidth={2.2} />
          </a>
          <a href="#how-it-works" className="pm-h-link">How It Works</a>
          <a href="#features" className="pm-h-link">Capabilities</a>
          <span className="pm-h-link pm-h-link--muted">Rx Scanner (Demo)</span>
        </nav>

        <button
          type="button"
          className={`pm-menu-header-trigger ${menuOpen ? 'is-open' : ''}`}
          onClick={onToggleMenu}
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
        >
          <span>{menuOpen ? 'Close' : 'Menu'}</span>
          <span className="pm-hamburger" aria-hidden="true">
            <span />
            <span />
          </span>
        </button>
      </div>
    </header>
  );
}
