"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

const STORAGE_KEY = "gpg_music_wanted";

export default function BackgroundMusic({ src = "/ambiance.mp3" }: { src?: string }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [wanted, setWanted] = useState(true);

  useEffect(() => {
    try { setWanted(localStorage.getItem(STORAGE_KEY) !== "0"); } catch {}
  }, []);

  const unlock = useCallback(async () => {
    const a = audioRef.current;
    if (!a) return;
    if (typeof window !== "undefined") {
      try { if (localStorage.getItem(STORAGE_KEY) === "0") return; } catch {}
    }
    try {
      await a.play();
      setPlaying(true);
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("touchstart", unlock);
    } catch {
      setPlaying(false);
    }
  }, []);

  useEffect(() => {
    const a = new Audio(src);
    a.loop = true;
    a.volume = 0.32;
    a.preload = "auto";
    a.muted = false;
    audioRef.current = a;

    a.play().then(() => {
      setPlaying(true);
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("touchstart", unlock);
    }).catch(() => {
      setPlaying(false);
      window.addEventListener("pointerdown", unlock, { capture: true });
      window.addEventListener("keydown", unlock, { capture: true });
      window.addEventListener("touchstart", unlock, { capture: true });
    });

    return () => {
      a.pause();
      audioRef.current = null;
      window.removeEventListener("pointerdown", unlock, { capture: true } as EventListenerOptions);
      window.removeEventListener("keydown", unlock, { capture: true } as EventListenerOptions);
      window.removeEventListener("touchstart", unlock, { capture: true } as EventListenerOptions);
    };
  }, [src, unlock]);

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
    try { await a.play(); setPlaying(true); } catch { setPlaying(false); }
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
      title={playing ? "Couper la musique" : "Lancer la musique (ou cliquez n’importe où)"}
    >
      {playing ? <Volume2 size={16} /> : <VolumeX size={16} />}
      <span style={{ fontSize: 12 }}>Musique</span>
      {!playing && wanted && <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#fbbf24" }} />}
    </button>
  );
}
