"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import LogoTag from "@/components/LogoTag";
import { useRouter } from "next/navigation";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { createClient } from "@/lib/supabase/client";
import type { Memory } from "@/lib/types";
import { LogOut, Search, Settings, User, Users, Newspaper, Menu, X, Compass, ChevronUp, ChevronLeft, MapPin } from "lucide-react";
import Starfield from "@/components/Starfield";
import CreateMemoryPanel from "@/components/CreateMemoryPanel";
import MemoryPanel from "@/components/MemoryPanel";
import PliersCursor from "@/components/PliersCursor";
import LikeHeart from "@/components/LikeHeart";

type SearchResult = { display_name: string; lat: string; lon: string; boundingbox?: string[] };
type MemoryLite = Memory & { thumb_url?: string | null; photo_count?: number };

const MEMORY_SOURCE_ID = "memories";
const MEMORY_LAYER_ID = "memories-layer";
const CLUSTER_SOURCE_ID = "memory-clusters";
const CLUSTER_LAYER_ID = "clusters-layer";
const CLUSTER_COUNT_LAYER_ID = "cluster-count-layer";

export default function GlobeApp() {
  const router = useRouter();
  const supabase = useMemo(() => { try { return createClient(); } catch { return null; } }, []);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<Array<{id: string; type: string; read: boolean; data: any; created_at: string}>>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
  const [cursorBiting, setCursorBiting] = useState(false);
  const [feedOpen, setFeedOpen] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getUser().then(({ data }) => setUserId(data.user?.id ?? null));
    const channel = supabase
      .channel("notifications")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` }, (payload) => {
        const newNotif = payload.new as any;
        setNotifications(prev => [newNotif, ...prev]);
        setUnreadCount(prev => prev + 1);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [supabase, userId]);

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
              tiles: ["https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/{z}/{y}/{x}.jpg"],
              tileSize: 256,
              attribution: "© EOX / Sentinel-2 cloudless",
              maxzoom: 8,
            },
            esri: {
              type: "raster",
              tiles: ["https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
              tileSize: 256,
              attribution: "Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community",
              maxzoom: 19,
            },
            labels: {
              type: "raster",
              tiles: ["https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"],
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
      } as any);

      try { map.setProjection({ type: "globe" }); } catch {}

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
      setMapReady(true);
      initMemoryLayers(map);
    });

    map.on("zoomend", () => setZoom(map.getZoom()));
    map.on("moveend", () => updateMemoryClusters(map));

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

    map.on("mousemove", (e) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) {
        setCursorPos({ x: e.point.x, y: e.point.y });
      }
    });

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  const initMemoryLayers = (map: maplibregl.Map) => {
    if (map.getSource(MEMORY_SOURCE_ID)) return;

    map.addSource(MEMORY_SOURCE_ID, {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
    });

    map.addSource(CLUSTER_SOURCE_ID, {
      type: "geojson",
      data: { type: "FeatureCollection", features: [] },
      cluster: true,
      clusterMaxZoom: 7,
      clusterRadius: 50,
    });

    map.addLayer({
      id: CLUSTER_LAYER_ID,
      type: "circle",
      source: CLUSTER_SOURCE_ID,
      filter: ["has", "point_count"],
      paint: {
        "circle-radius": [
          "step",
          ["get", "point_count"],
          20,
          10, 28,
          100, 36,
        ],
        "circle-color": [
          "step",
          ["get", "point_count"],
          "#7dd3fc",
          10, "#c4b5fd",
          100, "#a78bfa",
        ],
        "circle-stroke-width": 2,
        "circle-stroke-color": "#0b1022",
        "circle-opacity": 0.9,
      },
    });

    map.addLayer({
      id: CLUSTER_COUNT_LAYER_ID,
      type: "symbol",
      source: CLUSTER_SOURCE_ID,
      filter: ["has", "point_count"],
      layout: {
        "text-field": "{point_count_abbreviated}",
        "text-font": ["DIN Offc Pro Medium", "Arial Unicode MS Bold"],
        "text-size": 12,
      },
      paint: {
        "text-color": "#ffffff",
        "text-halo-color": "#0b1022",
        "text-halo-width": 1,
      },
    });

    map.addLayer({
      id: MEMORY_LAYER_ID,
      type: "symbol",
      source: MEMORY_SOURCE_ID,
      filter: ["!", ["has", "point_count"]],
      layout: {
        "icon-image": "memory-pin",
        "icon-size": 0.6,
        "icon-anchor": "bottom",
        "icon-allow-overlap": true,
        "icon-ignore-placement": true,
      },
      paint: {
        "icon-opacity": 1,
      },
    });

    addPinImages(map);
  };

  const addPinImages = (map: maplibregl.Map) => {
    const createPinSVG = (thumbUrl: string | null, isMine: boolean, isCluster: boolean, count?: number) => {
      const borderColor = isMine ? "#a78bfa" : "#7dd3fc";
      const dotColor = isMine ? "#a78bfa" : "#38bdf8";
      if (isCluster && count && count > 1) {
        return `<svg width="58" height="58" viewBox="0 0 58 58" xmlns="http://www.w3.org/2000/svg">
          <rect x="0" y="0" width="58" height="58" rx="14" fill="#0b1022" stroke="#c4b5fd" stroke-width="2"/>
          ${thumbUrl ? `<image x="2" y="2" width="54" height="54" href="${thumbUrl}" clip-path="url(#clip)"/>` : `<rect x="2" y="2" width="54" height="54" rx="12" fill="#111a33"/>`}
          <defs><clipPath id="clip"><rect x="2" y="2" width="54" height="54" rx="12"/></clipPath></defs>
          <circle cx="48" cy="10" r="11" fill="#7c3aed" stroke="#0b1022" stroke-width="2"/>
          <text x="48" y="13" font-size="11" font-weight="700" fill="#fff" text-anchor="middle" dominant-baseline="middle">${count > 99 ? "99+" : count}</text>
        </svg>`;
      }
      const thumb = thumbUrl ? `<image x="2" y="2" width="50" height="50" href="${thumbUrl}" clip-path="url(#clip)"/>` : `<rect x="2" y="2" width="50" height="50" rx="10" fill="#111a33"/>`;
      return `<svg width="54" height="66" viewBox="0 0 54 66" xmlns="http://www.w3.org/2000/svg">
        <defs><clipPath id="clip"><rect x="0" y="0" width="54" height="54" rx="12"/></clipPath></defs>
        <rect x="0" y="0" width="54" height="54" rx="12" fill="#0b1022" stroke="${borderColor}" stroke-width="2"/>
        ${thumb}
        <circle cx="27" cy="59" r="6" fill="${dotColor}" stroke="#0b1022" stroke-width="2"/>
      </svg>`;
    };

    const updatePinImages = () => {
      const uniquePins: Record<string, string> = {};
      memories.forEach(m => {
        const key = `${m.id}-${m.user_id === userId}`;
        if (!uniquePins[key]) {
          uniquePins[key] = createPinSVG(m.thumb_url || null, m.user_id === userId, false);
        }
      });
      Object.entries(uniquePins).forEach(([key, svg]) => {
        const imgName = `memory-pin-${key}`;
        if (!map.hasImage(imgName)) {
          const img = new Image();
          img.onload = () => { if (mapRef.current) mapRef.current!.addImage(imgName, img, { sdf: false }); };
          img.src = `data:image/svg+xml;base64,${btoa(svg)}`;
        }
      });
    };

    updatePinImages();
  };

  const updateMemoryClusters = (map: maplibregl.Map) => {
    if (!map.getSource(MEMORY_SOURCE_ID) || !map.getSource(CLUSTER_SOURCE_ID)) return;

    const currentZoom = map.getZoom();
    let features: GeoJSON.Feature[] = [];

    if (currentZoom >= 8) {
      features = memories.map(m => ({
        type: "Feature",
        id: m.id,
        geometry: { type: "Point", coordinates: [m.longitude, m.latitude] },
        properties: { id: m.id, thumb_url: m.thumb_url, mine: m.user_id === userId },
      }));
    } else {
      const cell = (v: number, size: number) => Math.floor(v / size);
      const size = currentZoom < 3 ? 18 : currentZoom < 5 ? 8 : currentZoom < 7 ? 3 : 1.2;
      const clusters: Record<string, MemoryLite[]> = {};
      memories.forEach(m => {
        const k = `${cell(m.latitude, size)}:${cell(m.longitude, size)}`;
        const arr = clusters[k] || [];
        arr.push(m);
        clusters[k] = arr;
      });
      features = Object.entries(clusters).map(([k, items]) => {
        const sorted = [...items].sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
        const rep = sorted[0];
        const lat = items.reduce((s, i) => s + i.latitude, 0) / items.length;
        const lng = items.reduce((s, i) => s + i.longitude, 0) / items.length;
        return {
          type: "Feature",
          id: k,
          geometry: { type: "Point", coordinates: [lng, lat] },
          properties: { cluster: true, point_count: items.length, thumb_url: rep.thumb_url, mine: rep.user_id === userId },
        };
      });
    }

    const source = map.getSource(MEMORY_SOURCE_ID) as maplibregl.GeoJSONSource;
    const clusterSource = map.getSource(CLUSTER_SOURCE_ID) as maplibregl.GeoJSONSource;
    if (source) source.setData({ type: "FeatureCollection", features: features.filter(f => f.properties && !f.properties.cluster) });
    if (clusterSource) clusterSource.setData({ type: "FeatureCollection", features: features.filter(f => f.properties && f.properties.cluster) });

    addPinImages(map);
  };

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    updateMemoryClusters(map);
  }, [memories, mapReady, userId, zoom]);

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
    setSearchOpen(false);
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

  const toggleNotifications = () => {
    setShowNotifications(!showNotifications);
    if (showNotifications) {
      setUnreadCount(0);
      notifications.filter(n => !n.read).forEach(n => {
        fetch(`/api/notifications/${n.id}/read`, { method: "POST" }).catch(() => {});
      });
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    }
  };

  const handleFeedToggle = () => {
    setFeedOpen(!feedOpen);
    if (!feedOpen) {
      loadMemories();
    }
  };

  const handleNotificationClick = (n: any) => {
    if (n.type === "friend_request" || n.type === "friend_accepted") {
      router.push("/social");
    } else if (n.type === "new_memory" || n.type === "like" || n.type === "comment") {
      router.push(`/?memory=${n.data?.memory_id}`);
    }
    setShowNotifications(false);
    setMenuOpen(false);
  };

  const handleCursorDown = () => setCursorBiting(true);
  const handleCursorUp = () => setCursorBiting(false);

  useEffect(() => {
    window.addEventListener("mousedown", handleCursorDown);
    window.addEventListener("mouseup", handleCursorUp);
    window.addEventListener("touchstart", handleCursorDown);
    window.addEventListener("touchend", handleCursorUp);
    return () => {
      window.removeEventListener("mousedown", handleCursorDown);
      window.removeEventListener("mouseup", handleCursorUp);
      window.removeEventListener("touchstart", handleCursorDown);
      window.removeEventListener("touchend", handleCursorUp);
    };
  }, []);

  const isMobile = typeof window !== "undefined" && window.innerWidth < 800;

  return (
    <div className="app-shell">
      <Starfield impacts={zoom < 3.2} prefersReducedMotion={prefersReducedMotion} />

      <header className={`topbar-minimal ${searchOpen ? "search-open" : ""} ${menuOpen ? "menu-open" : ""}`}>
        <div className="topbar-left">
          <button className="btn btn-ghost btn-icon" onClick={() => setSearchOpen(!searchOpen)} aria-label="Rechercher un lieu" title="Rechercher">
            <Search size={20} />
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
                    <div key={i} className="search-item" onClick={() => goToResult(r)}>
                      {r.display_name}
                    </div>
                  ))}
                </div>
              )}
            </form>
          )}
        </div>

        <div className="topbar-right">
          <button className="btn btn-ghost btn-icon" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu" title="Menu">
            <Menu size={20} />
            {unreadCount > 0 && <span className="notification-badge">{unreadCount > 9 ? "9+" : unreadCount}</span>}
          </button>
        </div>
      </header>

      {menuOpen && (
        <div className="menu-drawer glass" onClick={() => setMenuOpen(false)}>
          <div className="menu-drawer-content" onClick={(e) => e.stopPropagation()}>
            <div className="menu-header">
              <LogoTag />
              <button className="btn btn-ghost btn-icon" onClick={() => setMenuOpen(false)} aria-label="Fermer"><X size={24} /></button>
            </div>

            <div className="menu-section">
              <button className="menu-item" onClick={() => { router.push("/feed"); setMenuOpen(false); }}>
                <Newspaper size={20} /> Fil d'actualité
              </button>
              <button className="menu-item" onClick={() => { router.push("/social"); setMenuOpen(false); }}>
                <Users size={20} /> Amis
              </button>
              <button className="menu-item" onClick={() => { router.push("/profile"); setMenuOpen(false); }}>
                <User size={20} /> Mon profil
              </button>
              <button className="menu-item" onClick={() => { router.push("/settings"); setMenuOpen(false); }}>
                <Settings size={20} /> Réglages
              </button>
            </div>

            <div className="menu-section">
              <div className="menu-label">Filtre souvenirs</div>
              <select className="menu-select" value={scope} onChange={(e) => { setScope(e.target.value as any); setMenuOpen(false); }}>
                <option value="all">Publics</option>
                <option value="friends">Moi + amis</option>
                <option value="mine">Mes arts</option>
              </select>
            </div>

            {showNotifications && (
              <div className="menu-section notifications-panel">
                <div className="notifications-header">
                  <span>Notifications</span>
                  <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); toggleNotifications(); }}>Tout lu</button>
                </div>
                {notifications.length === 0 ? (
                  <p className="muted">Aucune notification</p>
                ) : (
                  notifications.slice(0, 10).map((n) => (
                    <button key={n.id} className={`notification-item ${!n.read ? "unread" : ""}`} onClick={(e) => { e.stopPropagation(); handleNotificationClick(n); }}>
                      <span className="notification-icon">{getNotificationIcon(n.type)}</span>
                      <span className="notification-text">{getNotificationText(n)}</span>
                      <span className="notification-time">{formatTime(n.created_at)}</span>
                    </button>
                  ))
                )}
              </div>
            )}

            <div className="menu-divider" />

            <button className="menu-item danger" onClick={logout}>
              <LogOut size={20} /> Déconnexion
            </button>
          </div>
        </div>
      )}

      <div ref={containerRef} style={{ position: "absolute", inset: 0, zIndex: 1 }} />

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

      <button
        className="feed-toggle glass"
        onClick={handleFeedToggle}
        aria-label={feedOpen ? "Fermer le fil d'actualité" : "Ouvrir le fil d'actualité"}
        title={feedOpen ? "Fermer le fil" : "Fil d'actualité"}
      >
        <ChevronUp size={24} />
      </button>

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

      {feedOpen && (
        <div className="feed-panel glass" onClick={() => setFeedOpen(false)}>
          <div className="feed-panel-content" onClick={(e) => e.stopPropagation()}>
            <div className="feed-header">
              <button className="back-btn" onClick={(e) => { e.stopPropagation(); setFeedOpen(false); }} aria-label="Retour au globe">
                <ChevronLeft size={22} />
                <span>Globe</span>
              </button>
              <div className="header-center">
                <LogoTag />
              </div>
              <div className="header-right" />
            </div>
            <div className="feed-filters">
              <select
                className="filter-select"
                value={scope}
                onChange={(e) => setScope(e.target.value as "all" | "friends" | "mine")}
              >
                <option value="all">Monde</option>
                <option value="friends">Amis</option>
                <option value="mine">Moi</option>
              </select>
            </div>
            <div className="feed-content">
              <div className="feed-list" role="feed">
                {memories.slice(0, 20).map((m) => (
                  <article key={m.id} className="feed-card">
                    <div className="card-media">
                      {m.thumb_url ? (
                        <img src={m.thumb_url} alt={m.title} loading="lazy" />
                      ) : (
                        <div className="card-placeholder">
                          <MapPin size={32} />
                        </div>
                      )}
                      <span className={`visibility-badge ${m.visibility === "public" ? "vis-public" : "vis-private"}`}>
                        {m.visibility === "public" ? "Monde" : "Privé"}
                      </span>
                    </div>
                    <div className="card-body">
                      <div className="card-header">
                        <div className="author-info">
                          <div className="author-avatar">
                            {m.author?.avatar_url ? (
                              <img src={m.author.avatar_url} alt="" />
                            ) : (
                              <span>{m.author?.username?.charAt(0).toUpperCase() || "?"}</span>
                            )}
                          </div>
                          <div className="author-details">
                            <span className="author-name">@{m.author?.username || "utilisateur"}</span>
                            <time className="card-date">{new Date(m.memory_date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</time>
                          </div>
                        </div>
                      </div>
                      <h2 className="card-title">{m.title}</h2>
                      <div className="card-actions">
                        <button
                          className="action-btn view-btn"
                          onClick={(e) => { e.stopPropagation(); openMemory(m); }}
                          aria-label="Voir sur le globe"
                        >
                          <MapPin size={18} />
                          <span>Voir</span>
                        </button>
                        <LikeHeart memoryId={m.id} initialLiked={!!m.liked_by_me} initialCount={m.likes_count ?? null} size={28} label={true} onChanged={loadMemories} />
                      </div>
                    </div>
                  </article>
                ))}
                {memories.length === 0 && (
                  <div className="feed-empty-state">
                    <MapPin size={48} className="empty-icon" />
                    <p>Aucun souvenir à afficher</p>
                    <span className="muted">Changez de filtre ou créez votre premier art</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {searching && <div style={{ position: "absolute", top: 84, left: "50%", transform: "translateX(-50%)", zIndex: 25 }} className="pill glass">Recherche...</div>}

      <PliersCursor x={cursorPos.x} y={cursorPos.y} biting={cursorBiting} />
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

function getNotificationIcon(type: string) {
  switch (type) {
    case "friend_request": return "👤";
    case "friend_accepted": return "✅";
    case "new_memory": return "📍";
    case "like": return "❤️";
    case "comment": return "💬";
    default: return "🔔";
  }
}

function getNotificationText(n: any) {
  switch (n.type) {
    case "friend_request": return `@${n.data?.requester_username} vous a envoyé une demande d'ami`;
    case "friend_accepted": return `@${n.data?.addressee_username} a accepté votre demande`;
    case "new_memory": return `@${n.data?.author_username} a publié « ${n.data?.memory_title} »`;
    case "like": return `@${n.data?.liker_username} a liké votre souvenir`;
    case "comment": return `@${n.data?.commenter_username} a commenté votre souvenir`;
    default: return "Nouvelle notification";
  }
}

function formatTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  if (diff < 60000) return "à l'instant";
  if (diff < 3600000) return `il y a ${Math.floor(diff / 60000)}min`;
  if (diff < 86400000) return `il y a ${Math.floor(diff / 3600000)}h`;
  return d.toLocaleDateString("fr-FR");
}

