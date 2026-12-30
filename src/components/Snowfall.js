import React, { useEffect, useRef } from 'react';

const MAX_FLAKES = 130;
const AREA_PER_FLAKE = 9000;

const makeFlake = (width, height, anywhere) => {
  const depth = Math.random();
  return {
    x: Math.random() * width,
    y: anywhere ? Math.random() * height : -6,
    radius: 0.9 + depth * 1.9,
    speed: 16 + depth * 30,
    sway: 6 + Math.random() * 12,
    phase: Math.random() * Math.PI * 2,
    opacity: 0.35 + depth * 0.5,
  };
};

// Sitne pahulje iza sadržaja. Ne prikazuju se korisnicima koji su u sustavu
// uključili smanjeno kretanje.
const Snowfall = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas && canvas.getContext && canvas.getContext('2d');
    if (!ctx) return undefined;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    let width = 0;
    let height = 0;
    let flakes = [];
    let frame;
    let last = null;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const previousWidth = width;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      // Na mobitelu se visina mijenja pri scrollu; pahulje tada ostaju iste.
      if (width !== previousWidth) {
        const count = Math.min(MAX_FLAKES, Math.round((width * height) / AREA_PER_FLAKE));
        flakes = Array.from({ length: count }, () => makeFlake(width, height, true));
      }
    };

    const draw = (now) => {
      const delta = last === null ? 0 : Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#fff';
      flakes.forEach((flake, index) => {
        flake.y += flake.speed * delta;
        flake.phase += delta * 0.8;
        if (flake.y > height + 6) flakes[index] = makeFlake(width, height, false);
        ctx.globalAlpha = flake.opacity;
        ctx.beginPath();
        ctx.arc(flake.x + Math.sin(flake.phase) * flake.sway, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fill();
      });
      frame = window.requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize);
    frame = window.requestAnimationFrame(draw);
    return () => {
      window.removeEventListener('resize', resize);
      window.cancelAnimationFrame(frame);
    };
  }, []);

  return <canvas ref={canvasRef} className="snowfall" aria-hidden="true" />;
};

export default Snowfall;
