"use client";

import { useEffect, useState, useRef } from "react";

type CanDef = { left: string; top: string; color: string; delay: string; dur: string; rot: number; scale: number; drift: number; ease: string };
type Impact = { id: number; x: number; y: number; color: string };
type EarthCan = { id: number; x: number; y: number; color: string; scale: number; progress: number; delay: string };

const COLORS = ["#ff4fd8", "#7dd3fc", "#a3ff12", "#fbbf24", "#c4b5fd", "#fb7185", "#34d399", "#ff7a00", "#60a5fa", "#f472b6"];

const BASE: CanDef[] = Array.from({ length: 9 }).map((_, i) => ({
  left: `${i * 9}%`, top: `${10 + i * 7}%`, color: COLORS[i % COLORS.length],
  delay: `${i * 1.3}s`, dur: "8s", rot: -18, scale: 0.9, drift: 28, ease: "linear",
}));

function Can({ color }: { color: string }) {
  return (
    <svg width="28" height="46" viewBox="0 0 28 46" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: "block" }}>
      <rect x="10" y="6" width="8" height="5" rx="1.5" fill="#d4d4d8" />
      <rect x="11.5" y="3" width="5" height="4" rx="1" fill="#a1a1aa" />
      <rect x="8.5" y="9.5" width="3.5" height="2" rx="0.5" fill={color} />
      <rect x="7" y="11" width="14" height="3" rx="1" fill="#e4e4e7" />
      <rect x="6" y="13" width="16" height="26" rx="3" fill={color} />
      <rect x="6" y="13" width="16" height="26" rx="3" fill="url(#shine)" />
      <rect x="7.5" y="20" width="13" height="10" rx="1.5" fill="rgba(0,0,0,0.25)" />
      <text x="14" y="27" fontSize="4.2" fontWeight="900" fill="#fff" textAnchor="middle" fontFamily="Arial Black, sans-serif">TAG</text>
      <ellipse cx="14" cy="39" rx="8" ry="2.2" fill="rgba(0,0,0,0.25)" />
      <defs>
        <linearGradient id="shine" x1="6" y1="13" x2="22" y2="39" gradientUnits="userSpaceOnUse">
          <stop stopColor="white" stopOpacity="0.35" />
          <stop offset="0.4" stopColor="white" stopOpacity="0.0" />
          <stop offset="1" stopColor="black" stopOpacity="0.25" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function EarthApproachingCan({ color, scale, progress }: { color: string; scale: number; progress: number }) {
  const currentScale = 0.3 + (scale - 0.3) * progress;
  const opacity = progress < 0.1 ? progress * 10 : progress > 0.9 ? (1 - progress) * 10 : 1;
  const zIndex = Math.floor(50 + progress * 50);
  return (
    <span
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        transform: `translate(-50%, -50%) scale(${currentScale})`,
        zIndex,
        opacity,
        pointerEvents: "none",
        transition: "transform 0.1s linear, opacity 0.1s linear",
      }}
    >
      <span className="can-body">
        <Can color={color} />
        <span
          className="spray-jet"
          style={{
            background: `linear-gradient(90deg, ${color}00 0%, ${color}55 18%, ${color}ff 72%, ${color} 100%)`,
            boxShadow: `0 0 10px ${color}, 0 0 24px ${color}88`,
          }}
        />
        <span className="spray-mist-dot" style={{ background: color, left: -10, top: 5 }} />
        <span className="spray-mist-dot" style={{ background: color, left: -24, top: 1, width: 3, height: 3 }} />
        <span className="spray-mist-dot" style={{ background: color, left: -38, top: 9, width: 2, height: 2 }} />
        <span className="spray-mist-dot" style={{ background: color, left: -52, top: 3, width: 3, height: 3 }} />
      </span>
    </span>
  );
}

export default function Starfield({ showCans = true, impacts = false }: { showCans?: boolean; impacts?: boolean }) {
  const [cans, setCans] = useState<CanDef[]>(BASE);
  const [booms, setBooms] = useState<Impact[]>([]);
  const [earthCans, setEarthCans] = useState<EarthCan[]>([]);
  const [zoomAlert, setZoomAlert] = useState(false);
  const lastWheelRef = useRef<number>(0);

  useEffect(() => {
    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    setCans(BASE.map((c, i) => ({
      ...c,
      left: `${rnd(-8, 78).toFixed(1)}%`,
      top: `${rnd(4, 76).toFixed(1)}%`,
      delay: `${rnd(0, 14).toFixed(2)}s`,
      dur: "8s",
      rot: -18 - rnd(-4, 10),
      scale: 0.65 + rnd(0, 0.45),
      drift: rnd(18, 42),
      color: COLORS[(i + Math.floor(rnd(0, COLORS.length))) % COLORS.length],
      ease: "linear",
    })));
  }, []);

  useEffect(() => {
    if (!impacts) { setBooms([]); return; }
    let id = 0;
    const tick = () => {
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      const x = 50 + (Math.random() - 0.5) * 26;
      const y = 52 + (Math.random() - 0.5) * 22;
      const impact: Impact = { id: ++id, x, y, color };
      setBooms((b) => [...b.slice(-6), impact]);
      setTimeout(() => setBooms((b) => b.filter((p) => p.id !== impact.id)), 1400);
    };
    tick();
    const t = setInterval(tick, 30000); // 1 toutes les 30s
    return () => clearInterval(t);
  }, [impacts]);

  // Bombes Terre-Vue (zoom < 2.5)
  useEffect(() => {
    if (!impacts) { setEarthCans([]); return; }
    let earthId = 0;
    const tick = () => {
      if (Math.random() > 0.33) return; // 1 sur 3
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      const delay = `${Math.random() * 2}s`;
      const scale = 0.8 + Math.random() * 0.7;
      const newCan: EarthCan = { id: ++earthId, x: 50, y: 50, color, scale, progress: 0, delay };
      setEarthCans((c) => [...c.slice(-2), newCan]);
      // Animer progress 0 -> 1 sur 3.5s
      let prog = 0;
      const animate = () => {
        prog += 1/350; // ~3.5s à 60fps
        if (prog >= 1) {
          setEarthCans((c) => c.filter((ec) => ec.id !== newCan.id));
          return;
        }
        setEarthCans((c) => c.map((ec) => ec.id === newCan.id ? { ...ec, progress: prog } : ec));
        requestAnimationFrame(animate);
      };
      requestAnimationFrame(animate);
      setTimeout(() => setEarthCans((c) => c.filter((ec) => ec.id !== newCan.id)), 4000);
    };
    tick();
    const t = setInterval(tick, 30000);
    return () => clearInterval(t);
  }, [impacts]);

  // Détection zoom + alerte
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) {
        const now = Date.now();
        if (now - lastWheelRef.current < 500) {
          // Vérifier si une bombe Terre-Vue est proche du centre
          const hasNearbyEarthCan = earthCans.some(ec => ec.progress > 0.3 && ec.progress < 0.8);
          if (hasNearbyEarthCan) {
            setZoomAlert(true);
            setTimeout(() => setZoomAlert(false), 2000);
          }
        }
        lastWheelRef.current = now;
      }
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => window.removeEventListener("wheel", onWheel);
  }, [earthCans]);

  return (
    <div className="starfield" aria-hidden>
      {showCans && cans.map((c, i) => (
        <span
          key={i}
          className="shooting-can"
          style={{
            left: c.left,
            top: c.top,
            color: c.color,
            animationDelay: c.delay,
            animationDuration: c.dur,
            animationTimingFunction: c.ease,
            ["--rot" as any]: `${c.rot}deg`,
            ["--scale" as any]: c.scale,
            ["--drift" as any]: `${c.drift}vh`,
          }}
        >
          <span className="can-body">
            <Can color={c.color} />
            <span
              className="spray-jet"
              style={{
                background: `linear-gradient(90deg, ${c.color}00 0%, ${c.color}55 18%, ${c.color}ff 72%, ${c.color} 100%)`,
                boxShadow: `0 0 10px ${c.color}, 0 0 24px ${c.color}88`,
              }}
            />
            <span className="spray-mist-dot" style={{ background: c.color, left: -10, top: 5 }} />
            <span className="spray-mist-dot" style={{ background: c.color, left: -24, top: 1, width: 3, height: 3 }} />
            <span className="spray-mist-dot" style={{ background: c.color, left: -38, top: 9, width: 2, height: 2 }} />
            <span className="spray-mist-dot" style={{ background: c.color, left: -52, top: 3, width: 3, height: 3 }} />
          </span>
        </span>
      ))}

      {impacts && booms.map((b) => (
        <span key={b.id} className="paint-impact" style={{ left: `${b.x}%`, top: `${b.y}%`, ["--boom" as any]: b.color }}>
          <span className="boom-ring" />
          <span className="boom-splat" />
          <span className="boom-drop d1" />
          <span className="boom-drop d2" />
          <span className="boom-drop d3" />
          <span className="boom-drop d4" />
        </span>
      ))}

      {impacts && earthCans.map((ec) => (
        <EarthApproachingCan key={ec.id} color={ec.color} scale={ec.scale} progress={ec.progress} />
      ))}

      {zoomAlert && (
        <div className="zoom-alert" aria-hidden="true" />
      )}
    </div>
  );
}

