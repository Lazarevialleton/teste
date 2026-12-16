"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import LogoTag from "@/components/LogoTag";
import LikeHeart from "@/components/LikeHeart";

type M = any;

export default function FeedPage() {
  const router = useRouter();
  const [items, setItems] = useState<M[]>([]);
  const [loading, setLoading] = useState(true);
  const [scope, setScope] = useState<"all" | "friends" | "mine">("all");

  const load = async (s = scope) => {
    setLoading(true);
    const r = await fetch(`/api/souvenirs?scope=${s}`, { cache: "no-store" });
    if (r.status === 401) { router.push("/login"); return; }
    const d = await r.json().catch(() => ({}));
    const list: M[] = d.memories || [];
    const detailed = await Promise.all(list.slice(0, 20).map(async (m: M) => {
      const dr = await fetch(`/api/souvenirs/${m.id}`, { cache: "no-store" });
      const dd = await dr.json().catch(() => ({}));
      return dd.memory || m;
    }));
    setItems(detailed);
    setLoading(false);
  };
  useEffect(() => { load(scope); }, [scope]);

  return (
    <main className="page-wrap">
      <div className="page-card glass" style={{ maxWidth: 860 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginBottom: 10, flexWrap: "wrap" }}>
          <div>
            <LogoTag />
            <p className="muted" style={{ margin: "8px 0 0" }}>Le fil des arts — scroll comme sur Insta.</p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <select className="btn btn-sm" value={scope} onChange={(e) => setScope(e.target.value as any)}>
              <option value="all">Publics</option>
              <option value="friends">Moi + amis</option>
              <option value="mine">Les miens</option>
            </select>
            <button className="btn" onClick={() => router.push("/")}>← Carte</button>
          </div>
        </div>

        {loading && <p className="muted">Chargement...</p>}
        <div className="feed-list">
          {items.map((m) => (
            <article key={m.id} className="memory-card-feed">
              {m.memory_photos?.[0]?.url ? (
                <img src={m.memory_photos[0].url} alt="" style={{ width: "100%", maxHeight: 520, objectFit: "cover", display: "block", background: "#0b1022" }} />
              ) : (
                <div style={{ height: 220, display: "grid", placeItems: "center", color: "var(--muted)", background: "#0b1022" }}>Pas de photo</div>
              )}
              <div className="memory-card-body">
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start", flexWrap: "wrap" }}>
                  <div>
                    <p className="muted" style={{ margin: 0, fontSize: 13 }}>{m.author?.username ? `@${m.author?.username}` : "Souvenir"} · {m.memory_date || ""}</p>
                    <h2 className="memory-title" style={{ marginTop: 6 }}>{m.title}</h2>
                  </div>
                  <span className={`badge ${m.visibility === "private" ? "badge-private" : "badge-public"}`}>{m.visibility === "private" ? "privé" : "public"}</span>
                </div>
                {m.description && <p style={{ margin: "12px 0 0", lineHeight: 1.65, whiteSpace: "pre-wrap" }}>{m.description}</p>}
                {m.audio_url && <div style={{ marginTop: 12 }}><audio controls preload="none" src={m.audio_url} style={{ width: "100%" }} /></div>}
                <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button className="btn btn-sm" onClick={() => router.push(`/?memory=${m.id}`)}>Voir sur la carte</button>
                  <LikeHeart memoryId={m.id} initialLiked={!!m.liked_by_me} initialCount={m.likes_count ?? null} size={30} />
                </div>
              </div>
            </article>
          ))}
          {!loading && items.length === 0 && <p className="muted">Aucun souvenir à afficher.</p>}
        </div>
      </div>
    </main>
  );
}
