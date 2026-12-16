"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

const STORAGE_KEY = "gpg_music_wanted";

// AudioContext partagé avec sfx.ts
let sharedAudioContext: AudioContext | null = null;
function getSharedAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioContext || sharedAudioContext.state === "closed") sharedAudioContext = new Ctx();
  return sharedAudioContext;
}

export default function BackgroundMusic({ src = "/ambiance.mp3" }: { src?: string }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [wanted, setWanted] = useState(true);
  const unlockRef = useRef<() => void>();

  useEffect(() => {
    try { setWanted(localStorage.getItem(STORAGE_KEY) !== "0"); } catch {}
  }, []);

  const tryPlay = useCallback(async () => {
    const a = audioRef.current;
    if (!a) return;
    if (!wanted) return;
    try {
      const actx = getSharedAudioContext();
      if (actx && actx.state === "suspended") await actx.resume();
      await a.play();
      setPlaying(true);
      if (unlockRef.current) {
        window.removeEventListener("pointerdown", unlockRef.current);
        window.removeEventListener("visibilitychange", unlockRef.current);
        unlockRef.current = undefined;
      }
    } catch {
      setPlaying(false);
    }
  }, [wanted]);

  useEffect(() => {
    const a = new Audio(src);
    a.loop = true;
    a.volume = 0.32;
    a.preload = "auto";
    a.muted = false;
    audioRef.current = a;

    a.play().then(() => {
      setPlaying(true);
    }).catch(() => {
      setPlaying(false);
      const unlock = () => tryPlay();
      unlockRef.current = unlock;
      window.addEventListener("pointerdown", unlock, { passive: true });
      window.addEventListener("visibilitychange", unlock, { passive: true });
    });

    return () => {
      a.pause();
      audioRef.current = null;
      if (unlockRef.current) {
        window.removeEventListener("pointerdown", unlockRef.current);
        window.removeEventListener("visibilitychange", unlockRef.current);
      }
    };
  }, [src, tryPlay]);

  const toggle = async () => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) {
      a.pause();
      setPlaying(false);
      setWanted(false);
      try { localStorage.setItem(STORAGE_KEY, "0"); } catch {}
      return;
    }
    setWanted(true);
    try { localStorage.setItem(STORAGE_KEY, "1"); } catch {}
    await tryPlay();
  };

  return (
    <button
      type="button"
      onClick={toggle}
      data-sfx="off"
      className="btn btn-sm glass"
      style={{ position: "fixed", left: 16, bottom: "calc(16px + env(safe-area-inset-bottom))", zIndex: 60, borderRadius: 999, padding: "10px 12px" }}
      aria-label={playing ? "Couper la musique" : "Lancer la musique"}
      aria-pressed={playing}
      title={playing ? "Couper la musique" : "Lancer la musique (ou cliquez n'importe où)"}
    >
      {playing ? <Volume2 size={16} /> : <VolumeX size={16} />}
      <span style={{ fontSize: 12 }}>Musique</span>
      {!playing && wanted && <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#fbbf24" }} />}
    </button>
  );
}
