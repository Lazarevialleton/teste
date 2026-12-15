"use client";

import { useEffect, useState } from "react";
import LogoTag from "@/components/LogoTag";
import Link from "next/link";
import { useParams } from "next/navigation";
import type { Memory } from "@/lib/types";

export default function MemoryPublicPage() {
  const params = useParams<{ id: string }>();
  const [memory, setMemory] = useState<Memory | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const r = await fetch(`/api/souvenirs/${params.id}`, { cache: "no-store" });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setError(d.error || "Souvenir introuvable ou non autorisé."); return; }
      setMemory(d.memory);
    })();
  }, [params.id]);

  return (
    <main className="page">
      <div className="page-inner">
        <div className="page-header">
          <div className="brand"><span className="brand-dot" /><LogoTag /></div>
          <Link className="btn" href="/">← Globe</Link>
        </div>
        {error && <div className="error">{error}</div>}
        {memory && (
          <div className="card glass">
            <h1 style={{ marginTop: 0 }}>{memory.title}</h1>
            <p className="muted">Par <Link href={`/profile/${memory.author?.username || ""}`} style={{ color: "#7dd3fc" }}>@{memory.author?.username}</Link> · {new Date(memory.memory_date).toLocaleDateString("fr-FR")}</p>
            {memory.description && <p style={{ lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{memory.description}</p>}
            <div className="photo-grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))" }}>
              {(memory.memory_photos || []).map((p) => (
                <button key={p.id} className="btn" style={{ padding: 0, overflow: "hidden" }} onClick={() => setLightbox(p.url || null)}>
                  <img className="photo-thumb" src={p.url} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      {lightbox && (
        <div onClick={() => setLightbox(null)} style={{ position: "fixed", inset: 0, zIndex: 100, background: "rgba(0,0,0,0.9)", display: "grid", placeItems: "center", cursor: "zoom-out" }}>
          <img src={lightbox} alt="Photo du souvenir" style={{ maxWidth: "92vw", maxHeight: "90vh", objectFit: "contain", borderRadius: 12 }} />
        </div>
      )}
    </main>
  );
}
