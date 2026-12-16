"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

export default function BackgroundMusic({ src = "/ambiance.mp3" }: { src?: string }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const a = new Audio(src);
    a.loop = true;
    a.volume = 0.35;
    a.preload = "auto";
    audioRef.current = a;

    const tryPlay = async () => {
      try { await a.play(); setPlaying(true); cleanup(); } catch { /* autoplay blocked until gesture */ }
    };
    const onFirstGesture = async () => {
      if (!audioRef.current) return;
      try { await audioRef.current.play(); setPlaying(true); } catch {}
      cleanup();
    };
    const cleanup = () => {
      window.removeEventListener("pointerdown", onFirstGesture);
      window.removeEventListener("keydown", onFirstGesture);
      window.removeEventListener("touchstart", onFirstGesture);
    };
    // try autoplay (may work on some desktops), otherwise start on first interaction
    tryPlay();
    window.addEventListener("pointerdown", onFirstGesture, { once: false });
    window.addEventListener("keydown", onFirstGesture, { once: false });
    window.addEventListener("touchstart", onFirstGesture, { once: false });
    return () => { cleanup(); a.pause(); audioRef.current = null; };
  }, [src]);

  const toggle = async () => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) { a.pause(); setPlaying(false); }
    else { try { await a.play(); setPlaying(true); } catch { setPlaying(false); } }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className="btn btn-sm glass"
      style={{ position: "fixed", left: 16, bottom: "calc(16px + env(safe-area-inset-bottom))", zIndex: 60, borderRadius: 999, padding: "10px 12px" }}
      aria-label={playing ? "Couper la musique" : "Lancer la musique"}
      title={playing ? "Couper la musique" : "Lancer la musique"}
    >
      {playing ? <Volume2 size={16} /> : <VolumeX size={16} />}
      <span style={{ fontSize: 12 }}>Musique</span>
    </button>
  );
}
