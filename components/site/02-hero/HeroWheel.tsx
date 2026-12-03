'use client';

import { useEffect, useRef, useState } from 'react';

export function HeroWheel() {
  const [spin, setSpin] = useState(0);
  const art = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!art.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: .35 });
    observer.observe(art.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={art} className="hero-art" data-visible={visible}>
      <div className="hero-orbit orbit-one" aria-hidden="true" />
      <div className="hero-orbit orbit-two" aria-hidden="true" />
      <div className="hero-wheel">
        <div className="hero-wheel-face" aria-hidden="true"
          style={{ rotate: `${spin * 765}deg` }} />
        <div key={spin} className="hero-wheel-pointer" aria-hidden="true" />
        <button className="hero-wheel-center" type="button"
          onClick={() => setSpin((count) => count + 1)}
          aria-label="Girar a roleta de demonstração">Girar</button>
      </div>
      <div className="hero-spark spark-one" aria-hidden="true">✦</div>
      <div className="hero-spark spark-two" aria-hidden="true">✳</div>
    </div>
  );
}
