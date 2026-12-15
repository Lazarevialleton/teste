"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { createClient } from "@/lib/supabase/client";
import type { Memory } from "@/lib/types";
import { LogOut, Search, Settings, User } from "lucide-react";
import CreateMemoryPanel from "@/components/CreateMemoryPanel";
import MemoryPanel from "@/components/MemoryPanel";

type SearchResult = { display_name: string; lat: string; lon: string; boundingbox?: string[] };

export default function GlobeApp() {
  const router = useRouter();
  const supabase = useMemo(() => { try { return createClient(); } catch { return null; } }, []);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [selected, setSelected] = useState<Memory | null>(null);
  const [creatingAt, setCreatingAt] = useState<{ lat: number; lng: number } | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);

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

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
        sources: {
          osm: {
            type: "raster",
            tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
            tileSize: 256,
            attribution: "© OpenStreetMap contributors",
            maxzoom: 19,
          },
        },
        layers: [
          {
            id: "background",
            type: "background",
            paint: { "background-color": "#050814" },
          },
          {
            id: "osm",
            type: "raster",
            source: "osm",
            paint: { "raster-saturation": -0.15, "raster-brightness-min": 0.75 },
          },
        ],
      },
      center: [2.35, 30],
      zoom: 1.6,
      maxZoom: 20,
      minZoom: 1,
      pitch: 0,
      bearing: 0,
      attributionControl: false,
      dragRotate: true,
      pitchWithRotate: true,
    });

    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");

    map.on("style.load", () => {
      try {
        map.setProjection({ type: "globe" } as any);
      } catch {
        // fallback: mercator si globe non supporté
      }
      setMapReady(true);
    });

    map.on("click", (e) => {
      const zoom = map.getZoom();
      if (zoom < 10) {
        setNotice("Zoomez davantage sur un lieu précis (rue/quartier) pour poser un souvenir.");
        map.flyTo({ center: [e.lngLat.lng, e.lngLat.lat], zoom: Math.max(zoom + 3, 12), duration: 900 });
        setTimeout(() => setNotice(null), 2800);
        return;
      }
      setSelected(null);
      setCreatingAt({ lat: e.lngLat.lat, lng: e.lngLat.lng });
      setShowCreate(true);
    });

    mapRef.current = map;
    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Render memory markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    memories.forEach((mem) => {
      const el = document.createElement("button");
      el.className = "memory-pin";
      el.title = mem.title;
      const mine = mem.user_id === userId;
      el.innerHTML = `<span class="memory-pin-label">${escapeHtml(mem.title)}</span><span class="memory-pin-dot" style="background:${mine ? "#a78bfa" : "#38bdf8"};box-shadow:0 0 0 3px rgba(255,255,255,.25),0 0 16px ${mine ? "#a78bfa" : "#38bdf8"}"></span>`;
      el.onclick = (ev) => {
        ev.stopPropagation();
        openMemory(mem);
      };
      const marker = new maplibregl.Marker({ element: el, anchor: "bottom" })
        .setLngLat([mem.longitude, mem.latitude])
        .addTo(map);
      markersRef.current.push(marker);
    });
  }, [memories, mapReady, userId]);

  const openMemory = async (mem: Memory) => {
    const res = await fetch(`/api/souvenirs/${mem.id}`, { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    setShowCreate(false);
    setCreatingAt(null);
    setSelected(data.memory);
    mapRef.current?.flyTo({ center: [mem.longitude, mem.latitude], zoom: Math.max(mapRef.current.getZoom(), 14), duration: 900 });
  };

  const onSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(query)}&limit=6&addressdetails=1&accept-language=fr`, {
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
    let zoom = 14;
    if (r.boundingbox) {
      const [south, north, west, east] = r.boundingbox.map(parseFloat);
      const latSpan = Math.max(0.001, Math.abs(north - south));
      const lngSpan = Math.max(0.001, Math.abs(east - west));
      const span = Math.max(latSpan, lngSpan);
      zoom = Math.max(4, Math.min(18, Math.round(8 - Math.log2(span))));
      // adresses précises => zoom rue
      if (span < 0.01) zoom = 17;
      else if (span < 0.05) zoom = 15;
    }
    mapRef.current?.flyTo({ center: [lng, lat], zoom, duration: 1400, essential: true });
    setResults([]);
    setQuery(r.display_name.split(",").slice(0, 3).join(","));
  };

  const resetNorth = () => {
    const map = mapRef.current;
    if (!map) return;
    map.easeTo({ bearing: 0, pitch: 0, duration: 700 });
  };

  const logout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="app-shell">
      <div className="starfield" style={{ opacity: 0.25 }} />

      <header className="topbar glass">
        <div className="brand">
          <span className="brand-dot" />
          <span>Souvenirs du Monde</span>
        </div>

        <form className="search-wrap" onSubmit={onSearch}>
          <Search size={16} className="search-icon" />
          <input
            className="search-input"
            placeholder="Rechercher une adresse, une ville, un pays..."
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

      <div ref={containerRef} style={{ position: "absolute", inset: 0, zIndex: 1 }} />

      <div className="side-controls">
        <button className="compass glass" onClick={resetNorth} title="Réorienter le nord vers le haut">
          N<span>nord</span>
        </button>
      </div>

      <div className="hint glass">
        Explorez le globe, zoomez sur une rue puis cliquez pour <strong style={{ color: "#e9efff" }}>poser un souvenir</strong>.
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
          onChanged={() => { loadMemories(); if (selected) openMemory(selected); }}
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
