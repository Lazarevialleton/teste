"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import LogoTag from "@/components/LogoTag";
import { useRouter } from "next/navigation";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { createClient } from "@/lib/supabase/client";
import type { Memory } from "@/lib/types";
import { LogOut, Search, Settings, User, Users, Newspaper, Menu, X, Compass } from "lucide-react";
import Starfield from "@/components/Starfield";
import CreateMemoryPanel from "@/components/CreateMemoryPanel";
import MemoryPanel from "@/components/MemoryPanel";

type SearchResult = { display_name: string; lat: string; lon: string; boundingbox?: string[] };
type MemoryLite = Memory & { thumb_url?: string | null; photo_count?: number };

export default function GlobeApp() {
  const router = useRouter();
  const supabase = useMemo(() => { try { return createClient(); } catch { return null; } }, []);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [memories, setMemories] = useState<MemoryLite[]>([]);
  const [selected, setSelected] = useState<Memory | null>(null);
  const [feed, setFeed] = useState<MemoryLite[]>([]);
  const [creatingAt, setCreatingAt] = useState<{ lat: number; lng: number } | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [scope, setScope] = useState<"all" | "friends" | "mine">("all");
  const [zoom, setZoom] = useState(1.6);
  const [searchOpen, setSearchOpen] = useState(false);
    const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
  }, [supabase]);

  const loadMemories = useCallback(async () => {
    const res = await fetch(`/api/souvenirs?scope=${scope}`, { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    setMemories(data.memories || []);
  }, [scope]);

  useEffect(() => { loadMemories(); }, [loadMemories]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          bluemarble: {
            type: "raster",
            tiles: [
              "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{y}/{x}.jpg",
            ],
            tileSize: 256,
            attribution: "© EOX / Sentinel-2 cloudless",
            maxzoom: 8,
          },
          esri: {
            type: "raster",
            tiles: [
              "https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
            ],
            tileSize: 256,
            attribution: "Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community",
            maxzoom: 19,
          },
          labels: {
            type: "raster",
            tiles: [
              "https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
            ],
            tileSize: 256,
            attribution: "© Esri",
            maxzoom: 19,
          },
        },
        layers: [
          { id: "bg", type: "background", paint: { "background-color": "#040814" } },
          { id: "bluemarble", type: "raster", source: "bluemarble", maxzoom: 7, paint: { "raster-saturation": 0.45, "raster-contrast": 0.2, "raster-brightness-min": 0.1, "raster-brightness-max": 1 } },
          { id: "esri", type: "raster", source: "esri", minzoom: 5, paint: { "raster-fade-duration": 200, "raster-saturation": 0.05 } },
          { id: "labels", type: "raster", source: "labels", minzoom: 2, paint: { "raster-fade-duration": 200, "raster-opacity": 0.95 } },
        ],
      },
      center: [2.35, 30],
      zoom: 1.6,
      maxZoom: 19,
      minZoom: 1,
      pitch: 0,
      bearing: 0,
      attributionControl: false,
      dragRotate: true,
      touchZoomRotate: true,
      fadeDuration: 0,
      renderWorldCopies: false,
      maxTileCacheSize: 300,
    });

    map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");
    map.scrollZoom.disable();
    map.on("wheel", (e: any) => {
      const oe = e.originalEvent as WheelEvent;
      if (!oe) return;
      oe.preventDefault();
      if (oe.ctrlKey) {
        const delta = -oe.deltaY * 0.01;
        map.easeTo({ zoom: map.getZoom() + delta, duration: 0, around: map.unproject([oe.offsetX, oe.offsetY]) });
      } else {
        map.panBy([oe.deltaX, oe.deltaY], { duration: 0 });
      }
    });

    map.on("style.load", () => {
      try { map.setProjection({ type: "globe" } as any); } catch {}
      setMapReady(true);
    });

    map.on("zoomend", () => setZoom(map.getZoom()));

    map.on("click", (e) => {
      const z = map.getZoom();
      if (z < 12) {
        setNotice("Zoomez encore plus près (rue/quartier) pour poser ton art.");
        map.flyTo({ center: [e.lngLat.lng, e.lngLat.lat], zoom: Math.max(z + 2, 14), duration: 800 });
        setTimeout(() => setNotice(null), 2600);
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

  const clusters = useMemo(() => {
    if (zoom >= 8) {
      return memories.map((m) => ({ key: m.id, lat: m.latitude, lng: m.longitude, items: [m], representative: m }));
    }
    const cell = (v: number, size: number) => Math.floor(v / size);
    const size = zoom < 3 ? 18 : zoom < 5 ? 8 : zoom < 7 ? 3 : 1.2;
    const map = new Map<string, MemoryLite[]>();
    for (const m of memories) {
      const k = `${cell(m.latitude, size)}:${cell(m.longitude, size)}`;
      const arr = map.get(k) || [];
      arr.push(m);
      map.set(k, arr);
    }
    return Array.from(map.entries()).map(([k, items]) => {
      const sorted = [...items].sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
      const rep = sorted[0];
      const lat = items.reduce((s, i) => s + i.latitude, 0) / items.length;
      const lng = items.reduce((s, i) => s + i.longitude, 0) / items.length;
      return { key: k, lat, lng, items: sorted, representative: rep };
    });
  }, [memories, zoom]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
    let visibleClusters = clusters;
    if (zoom < 3 && map) {
      const center = map.getCenter();
      visibleClusters = clusters.filter((c) => {
        const dx = c.lng - center.lng;
        const dy = c.lat - center.lat;
        return dx * dx + dy * dy < 180 * 180;
      });
    }
    visibleClusters.forEach((c) => {
      const el = document.createElement("button");
      el.className = "memory-pin";
      const rep = c.representative;
      const count = c.items.length;
      const thumb = rep.thumb_url;
      const mine = rep.user_id === userId;
      el.innerHTML = count > 1
        ? `<span class="memory-pin-cluster">${thumb ? `<img src="${thumb}" alt="" class="memory-pin-photo" />` : `<span class="memory-pin-photo memory-pin-empty"></span>`}<span class="memory-pin-badge">${count}</span></span>`
        : `<span class="memory-pin-frame" style="border-color:${mine ? "#a78bfa" : "#7dd3fc"}">${thumb ? `<img src="${thumb}" alt="" class="memory-pin-photo" />` : `<span class="memory-pin-photo memory-pin-empty">📍</span>`}</span><span class="memory-pin-dot" style="background:${mine ? "#a78bfa" : "#38bdf8"}"></span>`;
      el.onclick = (ev) => {
        ev.stopPropagation();
        if (count === 1) {
          openMemory(rep);
        } else {
          openCluster(c.items, c.lng, c.lat);
        }
      };
      const marker = new maplibregl.Marker({ element: el, anchor: "bottom" })
        .setLngLat([c.lng, c.lat])
        .addTo(map);
      markersRef.current.push(marker);
    });
  }, [clusters, mapReady, userId, zoom]);

  const openMemory = async (mem: MemoryLite, feedItems?: MemoryLite[]) => {
    const res = await fetch(`/api/souvenirs/${mem.id}`, { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    setShowCreate(false);
    setCreatingAt(null);
    setSelected(data.memory);
    if (feedItems && feedItems.length > 0) {
      setFeed(feedItems);
    } else {
      const near = memories
        .filter((m) => m.id !== mem.id)
        .map((m) => ({ ...m, dist: haversine(mem.latitude, mem.longitude, m.latitude, m.longitude) }))
        .sort((a, b) => a.dist - b.dist)
        .slice(0, 8);
      setFeed([mem, ...near]);
    }
    mapRef.current?.flyTo({ center: [mem.longitude, mem.latitude], zoom: Math.max(mapRef.current?.getZoom() || 10, 13.5), duration: 800 });
  };

  const openCluster = async (items: MemoryLite[], lng: number, lat: number) => {
    const sorted = [...items].sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
    mapRef.current?.flyTo({ center: [lng, lat], zoom: Math.max(mapRef.current?.getZoom() || 8, 11), duration: 700 });
    await openMemory(sorted[0], sorted);
  };

  const nearby = useMemo(() => {
    if (!selected) return [];
    return memories
      .filter((m) => m.id !== selected.id)
      .map((m) => ({ ...m, dist: haversine(selected.latitude, selected.longitude, m.latitude, m.longitude) }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 6);
  }, [selected, memories]);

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
    let z = 14;
    if (r.boundingbox) {
      const [south, north, west, east] = r.boundingbox.map(parseFloat);
      const span = Math.max(Math.abs(north - south), Math.abs(east - west), 0.001);
      z = Math.max(4, Math.min(18, Math.round(8 - Math.log2(span))));
      if (span < 0.01) z = 17;
      else if (span < 0.05) z = 15;
      else if (span < 0.2) z = 13;
    }
    mapRef.current?.flyTo({ center: [lng, lat], zoom: z, duration: 1400, essential: true });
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

  const isMobile = typeof window !== "undefined" && window.innerWidth < 800;

  return (
    <div className="app-shell">
      <Starfield impacts={zoom < 3.2} />

      {/* Topbar - Desktop: hidden, shows on hover top. Mobile: hamburger menu */}
      <header className={`topbar glass ${isMobile ? "visible" : ""} ${mobileDrawerOpen ? "drawer-open" : ""}`}>
        <div className="brand">
          <span className="brand-dot" />
          <LogoTag />
        </div>

        <div className={`search-wrap ${searchOpen ? "open" : "collapsed"}`}>
          <button className="btn btn-sm search-toggle" type="button" onClick={() => { setSearchOpen((v) => !v); setTimeout(() => (document.querySelector('.search-input') as HTMLInputElement | null)?.focus(), 50); }} aria-label="Rechercher une adresse" title="Rechercher">
            <Search size={16} />
          </button>
          {searchOpen && (
            <form className="search-form" onSubmit={onSearch}>
              <input
                className="search-input"
                placeholder="Rechercher une adresse, une ville..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoFocus
              />
              {results.length > 0 && (
                <div className="search-results glass">
                  {results.map((r, i) => (
                    <div key={i} className="search-item" onClick={() => { goToResult(r); setSearchOpen(false); }}>
                      {r.display_name}
                    </div>
                  ))}
                </div>
              )}
            </form>
          )}
        </div>

        {/* Desktop actions */}
        <div className="topbar-actions" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <select className="btn btn-sm" value={scope} onChange={(e) => setScope(e.target.value as any)} style={{ paddingRight: 8 }}>
            <option value="all">Publics</option>
            <option value="friends">Moi + amis</option>
            <option value="mine">Mes arts</option>
          </select>
          <button className="btn btn-sm" onClick={() => router.push("/feed")} title="Fil d'actu"><Newspaper size={16} /> <span className="hide-mobile">Fil</span></button>
          <button className="btn btn-sm" onClick={() => router.push("/social")} title="Amis"><Users size={16} /> <span className="hide-mobile">Amis</span></button>
          <button className="btn btn-sm" onClick={() => router.push("/profile")} title="Profil"><User size={16} /> <span className="hide-mobile">Profil</span></button>
          <button className="btn btn-sm" onClick={() => router.push("/settings")} title="Réglages"><Settings size={16} /></button>
          <button className="btn btn-sm btn-ghost" onClick={logout} title="Déconnexion"><LogOut size={16} /></button>
        </div>

        {/* Mobile hamburger */}
        <button className="mobile-menu-btn" onClick={() => setMobileDrawerOpen(!mobileDrawerOpen)} aria-label={mobileDrawerOpen ? "Fermer le menu" : "Ouvrir le menu"}>
          {mobileDrawerOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </header>

      {/* Mobile drawer */}
      {mobileDrawerOpen && (
        <div className="mobile-drawer glass" onClick={() => setMobileDrawerOpen(false)}>
          <div className="mobile-drawer-content" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-drawer-header">
              <LogoTag />
              <button onClick={() => setMobileDrawerOpen(false)} aria-label="Fermer"><X size={24} /></button>
            </div>
            <div className="mobile-drawer-section">
              <label className="mobile-drawer-label">Filtre</label>
              <select className="mobile-drawer-select" value={scope} onChange={(e) => { setScope(e.target.value as any); setMobileDrawerOpen(false); }}>
                <option value="all">Publics</option>
                <option value="friends">Moi + amis</option>
                <option value="mine">Mes arts</option>
              </select>
            </div>
            <div className="mobile-drawer-section">
              <button className="mobile-drawer-btn" onClick={() => { router.push("/feed"); setMobileDrawerOpen(false); }}><Newspaper size={20} /> Fil d'actu</button>
              <button className="mobile-drawer-btn" onClick={() => { router.push("/social"); setMobileDrawerOpen(false); }}><Users size={20} /> Amis</button>
              <button className="mobile-drawer-btn" onClick={() => { router.push("/profile"); setMobileDrawerOpen(false); }}><User size={20} /> Profil</button>
              <button className="mobile-drawer-btn" onClick={() => { router.push("/settings"); setMobileDrawerOpen(false); }}><Settings size={20} /> Réglages</button>
              <button className="mobile-drawer-btn mobile-drawer-btn-danger" onClick={() => { logout(); setMobileDrawerOpen(false); }}><LogOut size={20} /> Déconnexion</button>
            </div>
          </div>
        </div>
      )}

      <div ref={containerRef} style={{ position: "absolute", inset: 0, zIndex: 1 }} />

      {/* Desktop side controls (compass only on desktop) */}
      {!isMobile && (
        <div className="side-controls">
          <button className="compass glass" onClick={resetNorth} title="Réorienter le nord vers le haut">
            <Compass size={20} /><span>nord</span>
          </button>
        </div>
      )}

      <div className="hint glass">
        Survolez le globe, zoomez jusqu'au quartier puis cliquez pour <strong style={{ color: "#e9efff" }}>poser ton art</strong>.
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
          onClose={() => { setSelected(null); setFeed([]); }}
          onChanged={() => { loadMemories(); openMemory(selected as MemoryLite, feed); }}
          onDeleted={() => { setSelected(null); setFeed([]); loadMemories(); }}
          nearby={nearby}
          onOpenNearby={(m) => openMemory(m as MemoryLite)}
          feed={feed.filter((m) => m.id !== selected.id)}
          onBackToMap={() => { setSelected(null); setFeed([]); }}
        />
      )}

      {searching && <div style={{ position: "absolute", top: 84, left: "50%", transform: "translateX(-50%)", zIndex: 25 }} className="pill glass">Recherche...</div>}
    </div>
  );
}

function haversine(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
