"use client";

import { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { useMusic } from "@/lib/MusicContext";

export default function BackgroundMusic() {
  const { playing, wanted, toggle } = useMusic();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  if (!mounted) return null;

  return (
    <button
      type="button"
      onClick={toggle}
      data-sfx="off"
      className="btn btn-sm glass music-toggle-btn"
      style={{ position: "fixed", left: 16, bottom: "calc(16px + env(safe-area-inset-bottom))", zIndex: 60, borderRadius: 999, padding: "10px 14px" }}
      aria-label={playing ? "Couper la musique" : "Lancer la musique"}
      aria-pressed={playing}
      title={playing ? "Couper la musique" : "Lancer la musique"}
    >
      {playing ? <Volume2 size={16} /> : <VolumeX size={16} />}
      <span style={{ fontSize: 12, marginLeft: 6 }}>Musique</span>
      {!playing && wanted && <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#fbbf24", marginLeft: 6 }} />}
    </button>
  );
}

export function MusicVolumeControl() {
  const { volume, setVolume, wanted, setWanted, playing, toggle } = useMusic();
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  if (!mounted) return null;

  return (
    <div className="music-controls-panel glass" style={{ padding: 16, borderRadius: 16, marginTop: 8 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
        <button
          type="button"
          onClick={toggle}
          data-sfx="off"
          className="btn btn-sm"
          style={{ padding: "10px 14px", borderRadius: 12 }}
          aria-label={playing ? "Couper la musique" : "Lancer la musique"}
        >
          {playing ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
        <div style={{ flex: 1 }}>
          <label style={{ fontSize: 14, fontWeight: 500, color: "var(--text)" }}>Musique d'ambiance</label>
          <p className="muted" style={{ fontSize: 12, marginTop: 2 }}>{playing ? "En lecture" : wanted ? "En attente d'interaction" : "Désactivée"}</p>
        </div>
      </div>

      <div style={{ marginBottom: 12 }}>
        <label style={{ display: "block", fontSize: 13, color: "var(--muted)", marginBottom: 8 }}>Volume</label>
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={volume}
          onChange={(e) => setVolume(parseFloat(e.target.value))}
          style={{ width: "100%", accentColor: "#7dd3fc" }}
          aria-label="Volume de la musique"
        />
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontSize: 11, color: "var(--muted)" }}>
          <span>Muet</span>
          <span>{Math.round(volume * 100)}%</span>
          <span>Max</span>
        </div>
      </div>

      <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 14, cursor: "pointer" }}>
        <input
          type="checkbox"
          checked={wanted}
          onChange={(e) => setWanted(e.target.checked)}
          style={{ width: 18, height: 18, accentColor: "#7dd3fc" }}
        />
        <span>Lecture automatique au chargement (si autorisé par le navigateur)</span>
      </label>
    </div>
  );
}