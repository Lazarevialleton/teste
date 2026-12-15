"use client";

import { useEffect, useState } from "react";
import LogoTag from "@/components/LogoTag";
import Link from "next/link";
import type { Profile, Memory } from "@/lib/types";

export default function MyProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [myMemories, setMyMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const r = await fetch("/api/profile", { cache: "no-store" });
      const d = await r.json().catch(() => ({}));
      setProfile(d.profile || null);
      const m = await fetch("/api/souvenirs?mine=1", { cache: "no-store" }).then(x=>x.json()).catch(()=>({}));
      setMyMemories(m.memories || []);
      setLoading(false);
    })();
  }, []);

  return (
    <main className="page">
      <div className="page-inner">
        <div className="page-header">
          <div>
            <div className="brand" style={{ marginBottom: 10 }}><span className="brand-dot" /><LogoTag /></div>
            <h1 className="page-title">Mon profil</h1>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <Link className="btn" href="/">← Globe</Link>
            <Link className="btn" href="/settings">Réglages</Link>
          </div>
        </div>
        {loading ? <div className="muted">Chargement...</div> : profile && (
          <>
            <div className="card glass">
              <div style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ width: 84, height: 84, borderRadius: "50%", background: "linear-gradient(135deg,#2563eb,#7c3aed)", display: "grid", placeItems: "center", fontSize: 30, fontWeight: 700, overflow: "hidden" }}>
                  {profile.avatar_url ? <img src={profile.avatar_url} alt="Avatar" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : profile.username.slice(0, 1).toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ fontSize: 24, fontWeight: 700 }}>@{profile.username}</div>
                  {profile.display_name && <div className="muted">{profile.display_name}</div>}
                  {profile.bio && <p style={{ marginBottom: 0 }}>{profile.bio}</p>}
                </div>
                <div className="muted">{myMemories.length} souvenir(s)</div>
              </div>
            </div>
            <div className="card glass">
              <h2 style={{ marginTop: 0 }}>Mes souvenirs</h2>
              {myMemories.length === 0 ? <p className="muted">Aucun souvenir.</p> : (
                <div className="list">
                  {myMemories.map((m) => (
                    <div key={m.id} className="list-row">
                      <div>
                        <div style={{ fontWeight: 600 }}>{m.title}</div>
                        <div className="muted" style={{ fontSize: 13 }}>{new Date(m.memory_date).toLocaleDateString("fr-FR")}</div>
                      </div>
                      <span className={`pill ${m.visibility === "public" ? "pill-public" : "pill-private"}`}>{m.visibility === "public" ? "Public" : "Privé"}</span>
                    </div>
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
