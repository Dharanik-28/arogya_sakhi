import { useEffect, useState } from 'react';

export function SplashScreen() {
  const [leaving, setLeaving] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const leaveTimer = window.setTimeout(() => setLeaving(true), 1350);
    const removeTimer = window.setTimeout(() => setVisible(false), 1900);

    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(removeTimer);
    };
  }, []);

  useEffect(() => {
    if (!visible) return;

    const root = document.documentElement;
    const body = document.body;
    const rootOverflow = root.style.overflow;
    const bodyOverflow = body.style.overflow;
    const rootOverscrollBehavior = root.style.overscrollBehavior;
    const bodyOverscrollBehavior = body.style.overscrollBehavior;

    root.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    root.style.overscrollBehavior = 'none';
    body.style.overscrollBehavior = 'none';

    return () => {
      root.style.overflow = rootOverflow;
      body.style.overflow = bodyOverflow;
      root.style.overscrollBehavior = rootOverscrollBehavior;
      body.style.overscrollBehavior = bodyOverscrollBehavior;
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      className={`splash-screen${leaving ? ' splash-screen-exit' : ''}`}
      role="status"
      aria-label="Arogya Sakhi loading"
    >
      <div className="splash-glow splash-glow-one" aria-hidden="true" />
      <div className="splash-glow splash-glow-two" aria-hidden="true" />
      <div className="splash-content">
        <div className="splash-logo-wrap">
          <span className="splash-heartbeat splash-heartbeat-one" aria-hidden="true" />
          <span className="splash-heartbeat splash-heartbeat-two" aria-hidden="true" />
          <img
            src="/arogya-sakhi-mark.svg"
            alt=""
            aria-hidden="true"
            className="splash-logo"
          />
        </div>
        <p className="splash-title">Arogya Sakhi</p>
        <p className="splash-tagline">Healthcare for Every Community</p>
        <span className="splash-accent" aria-hidden="true" />
      </div>
    </div>
  );
}
