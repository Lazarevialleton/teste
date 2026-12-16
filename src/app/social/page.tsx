"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import LogoTag from "@/components/LogoTag";

type Profile = { id: string; username: string; display_name: string | null; avatar_url: string | null };

export default function SocialPage() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Profile[]>([]);
  const [friendships, setFriendships] = useState<any[]>([]);
  const [friends, setFriends] = useState<Profile[]>([]);
  const [userId, setUserId] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = async () => {
    const r = await fetch("/api/friends", { cache: "no-store" });
    if (r.status === 401) { router.push("/login"); return; }
    const d = await r.json().catch(() => ({}));
    setFriendships(d.friendships || []);
    setFriends(d.friends || []);
    setUserId(d.userId || "");
  };
  useEffect(() => { load(); }, []);

  const search = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setErr(null); setMsg(null);
    const r = await fetch(`/api/friends?q=${encodeURIComponent(q.trim())}`);
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(d.error || "Recherche impossible."); return; }
    setResults(d.profiles || []);
  };

  const add = async (id: string) => {
    setErr(null); setMsg(null);
    const r = await fetch("/api/friends", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ addressee_id: id }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(d.error || "Impossible."); return; }
    setMsg("Demande envoyée.");
    load();
  };

  const act = async (id: string, method: "PATCH" | "DELETE", status?: string) => {
    setErr(null); setMsg(null);
    const r = await fetch(`/api/friends/${id}`, { method, headers: { "Content-Type": "application/json" }, body: status ? JSON.stringify({ status }) : undefined });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(d.error || "Action impossible."); return; }
    load();
  };

  const pendingIn = friendships.filter((f) => f.status === "pending" && f.addressee_id === userId);
  const pendingOut = friendships.filter((f) => f.status === "pending" && f.requester_id === userId);

  return (
    <main className="page-wrap">
      <div className="page-card glass">
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", marginBottom: 10, flexWrap: "wrap" }}>
          <div>
            <LogoTag />
            <p className="muted" style={{ margin: "8px 0 0" }}>Trouve des gens, ajoute-les en ami, partage tes souvenirs.</p>
          </div>
          <button className="btn" onClick={() => router.push("/")}>← Carte</button>
        </div>

        {msg && <div className="ok" style={{ marginBottom: 12 }}>{msg}</div>}
        {err && <div className="error" style={{ marginBottom: 12 }}>{err}</div>}

        <section className="panel-section">
          <h3 className="section-title">Rechercher un pseudo</h3>
          <form onSubmit={search} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ex: alex" style={{ flex: 1, minWidth: 180 }} />
            <button className="btn btn-primary" type="submit">Rechercher</button>
          </form>
          <div className="stack" style={{ marginTop: 10 }}>
            {results.map((p) => (
              <div key={p.id} className="row-card">
                <Avatar p={p} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700 }}>{p.display_name || p.username}</div>
                  <div className="muted" style={{ fontSize: 13 }}>@{p.username}</div>
                </div>
                <button className="btn btn-sm" onClick={() => add(p.id)}>Ajouter</button>
              </div>
            ))}
            {q && results.length === 0 && <p className="muted">Aucun profil.</p>}
          </div>
        </section>

        <section className="panel-section">
          <h3 className="section-title">Demandes reçues</h3>
          <div className="stack">
            {pendingIn.map((f) => (
              <div key={f.id} className="row-card">
                <Avatar p={f.requester} />
                <div style={{ flex: 1 }}><b>{f.requester?.display_name || f.requester?.username}</b><div className="muted" style={{ fontSize: 13 }}>@{f.requester?.username}</div></div>
                <button className="btn btn-sm btn-primary" onClick={() => act(f.id, "PATCH", "accepted")}>Accepter</button>
                <button className="btn btn-sm btn-ghost" onClick={() => act(f.id, "PATCH", "rejected")}>Refuser</button>
              </div>
            ))}
            {pendingIn.length === 0 && <p className="muted">Aucune demande.</p>}
          </div>
        </section>

        <section className="panel-section">
          <h3 className="section-title">Demandes envoyées</h3>
          <div className="stack">
            {pendingOut.map((f) => (
              <div key={f.id} className="row-card">
                <Avatar p={f.addressee} />
                <div style={{ flex: 1 }}><b>{f.addressee?.display_name || f.addressee?.username}</b><div className="muted" style={{ fontSize: 13 }}>@{f.addressee?.username}</div></div>
                <button className="btn btn-sm btn-ghost" onClick={() => act(f.id, "DELETE")}>Annuler</button>
              </div>
            ))}
            {pendingOut.length === 0 && <p className="muted">Aucune demande en attente.</p>}
          </div>
        </section>

        <section className="panel-section">
          <h3 className="section-title">Mes amis</h3>
          <div className="stack">
            {friends.map((p) => (
              <div key={p.id} className="row-card">
                <Avatar p={p} />
                <div style={{ flex: 1 }}><b>{p.display_name || p.username}</b><div className="muted" style={{ fontSize: 13 }}>@{p.username}</div></div>
              </div>
            ))}
            {friends.length === 0 && <p className="muted">Ajoute tes premiers amis pour partager des souvenirs privés.</p>}
          </div>
        </section>
      </div>
    </main>
  );
}

function Avatar({ p }: { p: any }) {
  const name = p?.display_name || p?.username || "?";
  if (p?.avatar_url) return <img src={p.avatar_url} alt="" style={{ width: 42, height: 42, borderRadius: "50%", objectFit: "cover" }} />;
  return <div style={{ width: 42, height: 42, borderRadius: "50%", background: "#223055", display: "grid", placeItems: "center", fontWeight: 700 }}>{String(name).slice(0, 1).toUpperCase()}</div>;
}
