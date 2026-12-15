"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { Profile, Memory } from "@/lib/types";

export default function ProfilePage() {
  const params = useParams<{ username?: string }>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const url = params.username
        ? `/api/profile?username=${encodeURIComponent(params.username)}`
        : "/api/profile";
      const r = await fetch(url, { cache: "no-store" });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setError(d.error || "Profil introuvable."); setLoading(false); return; }
      setProfile(d.profile || null);
      setMemories(d.memories || []);
      setLoading(false);
    })();
  }, [params.username]);

  return (
    <main className="page">
      <div className="page-inner">
        <div className="page-header">
          <div>
            <div className="brand" style={{ marginBottom: 10 }}><span className="brand-dot" /><span>Souvenirs du Monde</span></div>
            <h1 className="page-title">Profil</h1>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Link className="btn" href="/">← Globe</Link>
            <Link className="btn" href="/settings">Réglages</Link>
          </div>
        </div>

        {error && <div className="error" style={{ marginBottom: 12 }}>{error}</div>}
        {loading ? <div className="muted">Chargement...</div> : profile && (
          <>
            <div className="card glass">
              <div style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}>
                <div style={{
                  width: 84, height: 84, borderRadius: "50%", objectFit: "cover",
                  background: "linear-gradient(135deg,#2563eb,#7c3aed)", display: "grid", placeItems: "center",
                  fontSize: 30, fontWeight: 700, overflow: "hidden",
                }}>
                  {profile.avatar_url
                    ? <img src={profile.avatar_url} alt="Avatar" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    : profile.username.slice(0, 1).toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ fontSize: 24, fontWeight: 700 }}>@{profile.username}</div>
                  {profile.display_name && <div className="muted">{profile.display_name}</div>}
                  {profile.bio && <p style={{ marginBottom: 0 }}>{profile.bio}</p>}
                </div>
                <div className="muted">{memories.length} souvenir(s) public(s)</div>
              </div>
            </div>

            <div className="card glass">
              <h2 style={{ marginTop: 0 }}>Souvenirs publics</h2>
              {memories.length === 0 ? <p className="muted">Aucun souvenir public.</p> : (
                <div className="list">
                  {memories.map((m) => (
                    <Link key={m.id} href={`/souvenirs/${m.id}`} className="memory-card">
                      <div style={{ fontWeight: 600 }}>{m.title}</div>
                      <div className="muted" style={{ fontSize: 13 }}>
                        {new Date(m.memory_date).toLocaleDateString("fr-FR")} · {m.latitude.toFixed(3)}, {m.longitude.toFixed(3)}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
