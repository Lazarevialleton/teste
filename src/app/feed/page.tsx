"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import LogoTag from "@/components/LogoTag";
import LikeHeart from "@/components/LikeHeart";
import { ChevronLeft, MapPin, MessageCircle, Map } from "lucide-react";

type Memory = {
  id: string;
  title: string;
  description: string | null;
  memory_date: string;
  latitude: number;
  longitude: number;
  visibility: "public" | "private";
  author?: { id: string; username: string; display_name: string | null; avatar_url: string | null };
  memory_photos?: Array<{ url: string | null }>;
  likes_count: number | null;
  liked_by_me: boolean;
  comments_count?: number;
  location_name?: string;
};

export default function FeedPage() {
  const router = useRouter();
  const [items, setItems] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [scope, setScope] = useState<"all" | "friends" | "mine">("all");

  const load = async (s = scope) => {
    setLoading(true);
    const r = await fetch(`/api/souvenirs?scope=${s}`, { cache: "no-store" });
    if (r.status === 401) { router.push("/login"); return; }
    const d = await r.json().catch(() => ({}));
    const list: Memory[] = d.memories || [];
    const detailed = await Promise.all(list.slice(0, 20).map(async (m: Memory) => {
      const dr = await fetch(`/api/souvenirs/${m.id}`, { cache: "no-store" });
      const dd = await dr.json().catch(() => ({}));
      return dd.memory || m;
    }));
    setItems(detailed);
    setLoading(false);
  };
  useEffect(() => { load(scope); }, [scope]);

  const handleViewOnMap = (memory: Memory) => {
    router.push(`/?memory=${memory.id}`);
  };

  const handleBackToGlobe = () => {
    router.push("/");
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
  };

  const getVisibilityLabel = (vis: string) => {
    return vis === "public" ? "Monde" : vis === "private" ? "Privé" : "Amis";
  };

  const getVisibilityClass = (vis: string) => {
    return vis === "public" ? "vis-public" : vis === "private" ? "vis-private" : "vis-friends";
  };

  return (
    <main className="feed-page">
      <header className="feed-header">
        <button className="back-btn" onClick={handleBackToGlobe} aria-label="Retour au globe">
          <ChevronLeft size={22} />
          <span>Globe</span>
        </button>
        <div className="header-center">
          <LogoTag />
        </div>
        <div className="header-right" />
      </header>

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
        {loading && <div className="feed-loading">Chargement des souvenirs...</div>}
        {!loading && items.length === 0 && (
          <div className="feed-empty-state">
            <MapPin size={48} className="empty-icon" />
            <p>Aucun souvenir à afficher</p>
            <span className="muted">Changez de filtre ou créez votre premier art</span>
          </div>
        )}
        <div className="feed-list" role="feed">
          {items.map((m) => (
            <article key={m.id} className="feed-card">
              <div className="card-media">
                {m.memory_photos?.[0]?.url ? (
                  <img src={m.memory_photos[0].url} alt={m.title} loading="lazy" />
                ) : (
                  <div className="card-placeholder">
                    <MapPin size={32} />
                  </div>
                )}
                <span className={`visibility-badge ${getVisibilityClass(m.visibility)}`}>
                  {getVisibilityLabel(m.visibility)}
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
                      <time className="card-date">{formatDate(m.memory_date)}</time>
                    </div>
                  </div>
                </div>
                <h2 className="card-title">{m.title}</h2>
                {m.location_name && (
                  <div className="card-location">
                    <MapPin size={14} />
                    <span>{m.location_name}</span>
                  </div>
                )}
                {m.description && <p className="card-description">{m.description}</p>}
                <div className="card-actions">
                  <button
                    className="action-btn view-btn"
                    onClick={() => handleViewOnMap(m)}
                    aria-label="Voir sur le globe"
                  >
                    <Map size={18} />
                    <span>Voir</span>
                  </button>
                  <LikeHeart
                    memoryId={m.id}
                    initialLiked={!!m.liked_by_me}
                    initialCount={m.likes_count ?? null}
                    size={28}
                    label={true}
                  />
                  <button className="action-btn comments-btn" aria-label="Commentaires">
                    <MessageCircle size={18} />
                    <span>{m.comments_count || 0}</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}