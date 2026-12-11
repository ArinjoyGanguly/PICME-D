import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Header } from './components/Header';
import { MobileMenu } from './components/MobileMenu';
import { HeroTransformation } from './components/HeroTransformation';
import { ProblemSection } from './components/ProblemSection';
import { SolutionSection } from './components/SolutionSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { FeaturesSection } from './components/FeaturesSection';
import { FinalCTA } from './components/FinalCTA';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { supabase } from './lib/supabase';

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const appRef = useRef(null);

  useEffect(() => {
    if (!supabase) return undefined;
    const isOAuthCallback =
      window.location.search.includes('code=') ||
      window.location.hash.includes('access_token=');

    supabase.auth.getSession().then(({ data }) => {
      const user = data?.session?.user || null;
      setAuthUser(user);
      if (isOAuthCallback && user) {
        setAuthOpen(true);
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const user = session?.user || null;
      setAuthUser(user);
      if (event === 'SIGNED_IN' && isOAuthCallback && user) {
        setAuthOpen(true);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = menuOpen || authOpen ? 'hidden' : '';
    return () => {
      document.documentElement.style.overflow = '';
    };
  }, [menuOpen, authOpen]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const ctx = gsap.context(() => {
      // 1. Problem Section — Dark transition, typography unmask, 4-card stagger & statement reveal
      const problemSec = document.getElementById('problem');
      if (problemSec) {
        const heading = problemSec.querySelector('.h2-editorial');
        const viewLink = problemSec.querySelector('.view-link');
        const cards = problemSec.querySelectorAll('.specimen-card');
        const lead = problemSec.querySelector('.about-large-lead');
        const cols = problemSec.querySelectorAll('.about-two-col p');

        if (heading) {
          gsap.from(heading, {
            clipPath: 'inset(0% 0% 100% 0%)',
            y: 26,
            opacity: 0,
            duration: 0.85,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: problemSec,
              start: 'top 82%',
              toggleActions: 'play none none reverse',
            },
          });
        }
        if (viewLink) {
          gsap.from(viewLink, {
            x: 16,
            opacity: 0,
            duration: 0.7,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: problemSec,
              start: 'top 82%',
              toggleActions: 'play none none reverse',
            },
          });
        }
        if (cards.length) {
          gsap.from(cards, {
            y: 32,
            scale: 0.97,
            opacity: 0,
            duration: 0.72,
            stagger: 0.09,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: problemSec.querySelector('.specimen-grid'),
              start: 'top 84%',
              toggleActions: 'play none none reverse',
            },
          });
        }
        if (lead) {
          gsap.from(lead, {
            y: 26,
            opacity: 0,
            duration: 0.85,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: lead,
              start: 'top 86%',
              toggleActions: 'play none none reverse',
            },
          });
        }
        if (cols.length) {
          gsap.from(cols, {
            y: 18,
            opacity: 0,
            duration: 0.7,
            stagger: 0.14,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: lead || problemSec,
              start: 'top 82%',
              toggleActions: 'play none none reverse',
            },
          });
        }
      }

      // 2. Solution Section — Vertical editorial heading, staggered tabs & deep card entrance
      const solutionSec = document.getElementById('solution');
      if (solutionSec) {
        const heading = solutionSec.querySelector('.h2-editorial');
        const desc = solutionSec.querySelector('.solution-desc');
        const tabs = solutionSec.querySelectorAll('.solution-tab');
        const rightStack = solutionSec.querySelector('.solution-right-stack');

        gsap.from([heading, desc].filter(Boolean), {
          y: 28,
          opacity: 0,
          duration: 0.8,
          stagger: 0.12,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: solutionSec,
            start: 'top 82%',
            toggleActions: 'play none none reverse',
          },
        });

        if (tabs.length) {
          gsap.from(tabs, {
            y: 14,
            opacity: 0,
            duration: 0.55,
            stagger: 0.07,
            ease: 'power2.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: solutionSec.querySelector('.solution-tabs'),
              start: 'top 88%',
              toggleActions: 'play none none reverse',
            },
          });
        }

        if (rightStack) {
          gsap.from(rightStack, {
            y: 36,
            scale: 0.97,
            opacity: 0,
            duration: 0.9,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: rightStack,
              start: 'top 85%',
              toggleActions: 'play none none reverse',
            },
          });
        }
      }

      // 3. How It Works — Sequential 3 steps with rotating icon entrance
      const stepsSec = document.getElementById('how-it-works');
      if (stepsSec) {
        const headerRow = stepsSec.querySelector('.headline-row');
        const stepCards = stepsSec.querySelectorAll('.step-card');
        const stepIcons = stepsSec.querySelectorAll('.step-icon');

        if (headerRow) {
          gsap.from(headerRow, {
            y: 24,
            opacity: 0,
            duration: 0.75,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: stepsSec,
              start: 'top 82%',
              toggleActions: 'play none none reverse',
            },
          });
        }

        if (stepCards.length) {
          gsap.from(stepCards, {
            y: 30,
            opacity: 0,
            duration: 0.72,
            stagger: 0.14,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: stepsSec.querySelector('.steps-grid'),
              start: 'top 84%',
              toggleActions: 'play none none reverse',
            },
          });
        }

        if (stepIcons.length) {
          gsap.from(stepIcons, {
            scale: 0.65,
            rotation: -18,
            opacity: 0,
            duration: 0.7,
            stagger: 0.14,
            ease: 'back.out(1.4)',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: stepsSec.querySelector('.steps-grid'),
              start: 'top 84%',
              toggleActions: 'play none none reverse',
            },
          });
        }
      }

      // 4. Capabilities (Features) — Progressive rows + horizontal description reveal
      const featuresSec = document.getElementById('features');
      if (featuresSec) {
        const headerRow = featuresSec.querySelector('.headline-row');
        const rows = featuresSec.querySelectorAll('.press-row');
        const descs = featuresSec.querySelectorAll('.press-row-desc');

        if (headerRow) {
          gsap.from(headerRow, {
            y: 24,
            opacity: 0,
            duration: 0.75,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: featuresSec,
              start: 'top 84%',
              toggleActions: 'play none none reverse',
            },
          });
        }

        if (rows.length) {
          gsap.from(rows, {
            y: 20,
            opacity: 0,
            duration: 0.65,
            stagger: 0.1,
            ease: 'power2.out',
            clearProps: 'opacity,transform',
            scrollTrigger: {
              trigger: featuresSec.querySelector('.press-list'),
              start: 'top 84%',
              toggleActions: 'play none none reverse',
            },
          });
        }

        if (descs.length) {
          gsap.from(descs, {
            x: -20,
            opacity: 0,
            duration: 0.7,
            stagger: 0.1,
            ease: 'power2.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: featuresSec.querySelector('.press-list'),
              start: 'top 84%',
              toggleActions: 'play none none reverse',
            },
          });
        }
      }

      // 6. Final CTA — Powerful typography-driven entrance + arrow box
      const ctaSec = document.getElementById('early-access');
      if (ctaSec) {
        const words = ctaSec.querySelectorAll('.be-giant');
        const arrowBox = ctaSec.querySelector('.be-arrow-box');

        if (words.length) {
          gsap.from(words, {
            clipPath: 'inset(0% 0% 100% 0%)',
            y: 34,
            opacity: 0,
            duration: 0.85,
            stagger: 0.12,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: ctaSec,
              start: 'top 88%',
              toggleActions: 'play none none reverse',
            },
          });
        }

        if (arrowBox) {
          gsap.from(arrowBox, {
            scale: 0.88,
            opacity: 0,
            duration: 0.7,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: ctaSec,
              start: 'top 88%',
              toggleActions: 'play none none reverse',
            },
          });
        }
      }

      // 7. Footer — Intentional staggered settle into view
      const footerEl = document.getElementById('footer-subscribe');
      if (footerEl) {
        const cols = footerEl.querySelectorAll('.footer-grid > div, .footer-cols > div');
        if (cols.length) {
          gsap.from(cols, {
            y: 18,
            opacity: 0,
            duration: 0.65,
            stagger: 0.08,
            ease: 'power2.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: footerEl,
              start: 'top 90%',
              toggleActions: 'play none none reverse',
            },
          });
        }
      }
    }, appRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={appRef}>
      <div className="paper-grain-overlay" aria-hidden="true" />
      <Header menuOpen={menuOpen} onToggleMenu={() => setMenuOpen((prev) => !prev)} />
      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} />

      <main>
        <HeroTransformation />
        <ProblemSection />
        <SolutionSection />
        <HowItWorksSection />
        <FeaturesSection />
        <FinalCTA onOpenAuth={() => setAuthOpen(true)} />
      </main>

      <Footer />
      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        user={authUser}
        onUserChange={setAuthUser}
      />
    </div>
  );
}
