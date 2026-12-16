"use client";

import { createContext, useContext, useEffect, useRef, useState, useCallback, ReactNode } from "react";

const STORAGE_KEY = "gpg_music_wanted";
const VOLUME_KEY = "gpg_music_volume";

let sharedAudioContext: AudioContext | null = null;
function getSharedAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioContext || sharedAudioContext.state === "closed") sharedAudioContext = new Ctx();
  return sharedAudioContext;
}

interface MusicContextType {
  playing: boolean;
  wanted: boolean;
  volume: number;
  toggle: () => Promise<void>;
  setVolume: (v: number) => void;
  setWanted: (w: boolean) => void;
}

const MusicContext = createContext<MusicContextType | null>(null);

export function MusicProvider({ children, src = "/ambiance.mp3" }: { children: ReactNode; src?: string }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [wanted, setWanted] = useState(true);
  const [volume, setVolumeState] = useState(0.32);
  const unlockRef = useRef<() => void>();
  const initRef = useRef(false);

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

  const setVolume = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    setVolumeState(clamped);
    if (audioRef.current) audioRef.current.volume = clamped;
    try { localStorage.setItem(VOLUME_KEY, String(clamped)); } catch {}
  }, []);

  const toggle = useCallback(async () => {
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
  }, [playing, tryPlay]);

  useEffect(() => {
    try {
      const savedVolume = localStorage.getItem(VOLUME_KEY);
      if (savedVolume !== null) {
        const v = parseFloat(savedVolume);
        if (!isNaN(v)) setVolumeState(v);
      }
      const savedWanted = localStorage.getItem(STORAGE_KEY);
      setWanted(savedWanted !== "0");
    } catch {}
  }, []);

  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;

    const a = new Audio(src);
    a.loop = true;
    a.volume = volume;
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
  }, [src, volume, tryPlay]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  const value = { playing, wanted, volume, toggle, setVolume, setWanted };

  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
}

export function useMusic() {
  const ctx = useContext(MusicContext);
  if (!ctx) throw new Error("useMusic must be used within MusicProvider");
  return ctx;
}