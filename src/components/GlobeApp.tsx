"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Memory } from "@/lib/types";
import { LocateFixed, LogOut, Plus, Search, Settings, User, Layers3 } from "lucide-react";
import CreateMemoryPanel from "@/components/CreateMemoryPanel";
import MemoryPanel from "@/components/MemoryPanel";

const Globe = dynamic(() => import("react-globe.gl"), { ssr: false });

type Pin = { id: string; lat: number; lng: number; title: string; visibility: "public" | "private"; isMine: boolean };

type SearchResult = { display_name: string; lat: string; lon: string };

export default function GlobeApp() {
  const router = useRouter();
  const supabase = useMemo(() => {
    try { return createClient(); } catch { return null; }
  }, []);
  const globeRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ w: 800, h: 600 });
  const [userId, setUserId] = useState<string | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [selected, setSelected] = useState<Memory | null>(null);
  const [creatingAt, setCreatingAt] = useState<{ lat: number; lng: number } | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [labels, setLabels] = useState<Array<{ text: string; lat: number; lng: number; kind: string }>>([]);

  useEffect(() => {
    const measure = () => {
      if (!containerRef.current) return;
      const r = containerRef.current.getBoundingClientRect();
      setDims({ w: r.width, h: r.height });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
  }, [supabase]);

  const loadMemories = useCallback(async () => {
    const res = await fetch("/api/souvenirs", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    setMemories(data.memories || []);
  }, []);

  useEffect(() => { loadMemories(); }, [loadMemories]);

  // Noms de lieux progressifs (gratuit, via Nominatim) selon le niveau de zoom
  useEffect(() => {
    const id = setTimeout(async () => {
      const pov = globeRef.current?.pointOfView?.();
      const alt = pov?.altitude ?? 2.2;
      if (alt > 1.7) { setLabels([]); return; }
      const zoom = alt < 0.25 ? 14 : alt < 0.55 ? 10 : alt < 1.0 ? 6 : 3;
      const countries = alt > 0.55;
      const q = countries ? "[country]" : "[city]";
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=40&addressdetails=0`, { headers: { "Accept-Language": "fr" } });
        const data = await r.json().catch(() => []);
        setLabels((data || []).filter((d: any) => {
          const lat = parseFloat(d.lat), lng = parseFloat(d.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
          if (pov) {
            let dl = Math.abs(lng - pov.lng); if (dl > 180) dl = 360 - dl;
            if (Math.abs(lat - pov.lat) > 45 || dl > 90) return false;
          }
          return true;
        }).slice(0, zoom).map((d: any) => ({
          text: d.display_name.split(",")[0], lat: parseFloat(d.lat), lng: parseFloat(d.lon), kind: d.type || "",
        })));
      } catch { setLabels([]); }
    }, 700);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    // vue initiale
    const t = setTimeout(() => {
      if (globeRef.current) {
        globeRef.current.pointOfView({ lat: 20, lng: 0, altitude: 2.2 }, 0);
        const controls = globeRef.current.controls();
        if (controls) {
          controls.autoRotate = true;
          controls.autoRotateSpeed = 0.35;
          controls.enableDamping = true;
          controls.dampingFactor = 0.08;
          controls.minDistance = 120;
          controls.maxDistance = 500;
        }
      }
    }, 300);
    return () => clearTimeout(t);
  }, []);

  const pins: Pin[] = useMemo(() => memories.map((m) => ({
    id: m.id,
    lat: m.latitude,
    lng: m.longitude,
    title: m.title,
    visibility: m.visibility,
    isMine: m.user_id === userId,
  })), [memories, userId]);

  const handleGlobeClick = (coords: { lat: number; lng: number }) => {
    const altitude = globeRef.current?.pointOfView?.().altitude ?? 2.5;
    // limite la création quand trop dézoomé pour éviter les placements imprécis
    if (altitude > 1.6) {
      setNotice("Zoomez davantage sur un lieu précis pour y poser un souvenir.");
      globeRef.current?.pointOfView({ lat: coords.lat, lng: coords.lng, altitude: 0.55 }, 900);
      setTimeout(() => setNotice(null), 2600);
      return;
    }
    setSelected(null);
    setCreatingAt({ lat: coords.lat, lng: coords.lng });
    setShowCreate(true);
  };

  const openMemory = async (pin: Pin) => {
    const res = await fetch(`/api/souvenirs/${pin.id}`, { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    setShowCreate(false);
    setCreatingAt(null);
    setSelected(data.memory);
    globeRef.current?.pointOfView({ lat: pin.lat, lng: pin.lng, altitude: 0.8 }, 900);
  };

  const onSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=6&addressdetails=1`, {
        headers: { "Accept-Language": "fr" },
      });
      const data = await r.json();
      setResults(data || []);
    } finally {
      setSearching(false);
    }
  };

  const goToResult = (r: SearchResult) => {
    const lat = parseFloat(r.lat);
    const lng = parseFloat(r.lon);
    globeRef.current?.pointOfView({ lat, lng, altitude: 0.35 }, 1200);
    setResults([]);
    setQuery(r.display_name.split(",").slice(0, 2).join(","));
  };

  const resetNorth = () => {
    const pov = globeRef.current?.pointOfView?.();
    if (!pov) return;
    // react-globe.gl ne gère pas le roulis directement; on recentre en gardant lat/lng/altitude
    globeRef.current.pointOfView({ lat: pov.lat, lng: pov.lng, altitude: pov.altitude }, 600);
    const controls = globeRef.current.controls?.();
    if (controls) {
      // remet la caméra "droite" via up vector
      controls.object.up.set(0, 1, 0);
      controls.update?.();
    }
  };

  const recenter = () => {
    globeRef.current?.pointOfView({ lat: 20, lng: 0, altitude: 2.2 }, 1000);
  };

  const logout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="app-shell" ref={containerRef}>
      <div className="starfield" />

      <header className="topbar glass">
        <div className="brand">
          <span className="brand-dot" />
          <span>Souvenirs du Monde</span>
        </div>

        <form className="search-wrap" onSubmit={onSearch}>
          <Search size={16} className="search-icon" />
          <input
            className="search-input"
            placeholder="Rechercher une ville, un pays, une adresse..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {results.length > 0 && (
            <div className="search-results glass">
              {results.map((r, i) => (
                <div key={i} className="search-item" onClick={() => goToResult(r)}>
                  {r.display_name}
                </div>
              ))}
            </div>
          )}
        </form>

        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button className="btn btn-sm" onClick={() => router.push("/profile")} title="Profil"><User size={16} /> <span className="hide-mobile">Profil</span></button>
          <button className="btn btn-sm" onClick={() => router.push("/settings")} title="Réglages"><Settings size={16} /></button>
          <button className="btn btn-sm btn-ghost" onClick={logout} title="Déconnexion"><LogOut size={16} /></button>
        </div>
      </header>

      <div style={{ position: "absolute", inset: 0, zIndex: 1 }}>
        <Globe
          ref={globeRef}
          width={dims.w}
          height={dims.h}
          globeImageUrl="https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
          bumpImageUrl="https://unpkg.com/three-globe/example/img/earth-topology.png"
          backgroundImageUrl="https://unpkg.com/three-globe/example/img/night-sky.png"
          showAtmosphere={true}
          atmosphereColor="#7dd3fc"
          atmosphereAltitude={0.18}
          onGlobeClick={handleGlobeClick}
          labelsData={labels}
          labelLat={(d: any) => d.lat}
          labelLng={(d: any) => d.lng}
          labelText={(d: any) => d.text}
          labelSize={0.6}
          labelDotRadius={0.25}
          labelColor={() => "rgba(235,242,255,0.9)"}
          labelResolution={2}
          htmlElementsData={pins}
          htmlLat={(d: any) => d.lat}
          htmlLng={(d: any) => d.lng}
          htmlAltitude={0.02}
          htmlElement={(d: any) => {
            const el = document.createElement("div");
            el.style.cursor = "pointer";
            el.style.transform = "translate(-50%, -100%)";
            el.innerHTML = `<div style="display:flex;flex-direction:column;align-items:center;gap:2px;">
              <div style="background:${d.isMine ? '#a78bfa' : '#38bdf8'};color:#04101d;font-size:10px;font-weight:700;padding:3px 7px;border-radius:999px;white-space:nowrap;max-width:140px;overflow:hidden;text-overflow:ellipsis;box-shadow:0 4px 14px rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.5)">${escapeHtml(d.title)}</div>
              <div style="width:10px;height:10px;border-radius:50%;background:${d.isMine ? '#a78bfa' : '#38bdf8'};box-shadow:0 0 0 3px rgba(255,255,255,.25),0 0 16px ${d.isMine ? '#a78bfa' : '#38bdf8'}"></div>
              <div style="width:2px;height:10px;background:${d.isMine ? '#a78bfa' : '#38bdf8'}"></div>
            </div>`;
            el.onclick = (ev) => { ev.stopPropagation(); openMemory(d as Pin); };
            return el;
          }}
        />
      </div>

      <div className="side-controls">
        <button className="compass glass" onClick={resetNorth} title="Réorienter le nord vers le haut">
          N<span>nord</span>
        </button>
        <button className="btn glass" style={{ width: 52, height: 52, padding: 0 }} onClick={recenter} title="Vue générale">
          <LocateFixed size={20} />
        </button>
        <button className="btn glass" style={{ width: 52, height: 52, padding: 0 }} onClick={() => { const pov = globeRef.current?.pointOfView?.(); if (pov) globeRef.current.pointOfView({ ...pov, altitude: Math.max(0.2, pov.altitude * 0.6) }, 500); }} title="Zoomer">
          <Plus size={20} />
        </button>
        <button className="btn glass" style={{ width: 52, height: 52, padding: 0 }} onClick={() => { const pov = globeRef.current?.pointOfView?.(); if (pov) globeRef.current.pointOfView({ ...pov, altitude: Math.min(3, pov.altitude * 1.6) }, 500); }} title="Dézoomer">
          <Layers3 size={20} />
        </button>
      </div>

      <div className="hint glass">
        Faites tourner le globe, zoomez sur un lieu puis cliquez pour <strong style={{ color: "#e9efff" }}>poser un souvenir</strong>.
        <div style={{ marginTop: 6, fontSize: 12 }}>Les noms de lieux s’affichent sur la carte selon le niveau de zoom.</div>
        {notice && <div style={{ marginTop: 8, color: "#fcd34d" }}>{notice}</div>}
      </div>

      {showCreate && creatingAt && (
        <CreateMemoryPanel
          lat={creatingAt.lat}
          lng={creatingAt.lng}
          onClose={() => { setShowCreate(false); setCreatingAt(null); }}
          onCreated={() => { setShowCreate(false); setCreatingAt(null); loadMemories(); }}
        />
      )}

      {selected && (
        <MemoryPanel
          memory={selected}
          currentUserId={userId}
          onClose={() => setSelected(null)}
          onChanged={() => { loadMemories(); if (selected) openMemory({ id: selected.id, lat: selected.latitude, lng: selected.longitude, title: selected.title, visibility: selected.visibility, isMine: selected.user_id === userId }); }}
          onDeleted={() => { setSelected(null); loadMemories(); }}
        />
      )}

      {searching && <div style={{ position: "absolute", top: 84, left: "50%", transform: "translateX(-50%)", zIndex: 25 }} className="pill glass">Recherche...</div>}
    </div>
  );
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] || c));
}
