"use client";

import { useEffect, useState } from "react";
import type { Memory, Comment } from "@/lib/types";
import { Heart, Send, Trash2, X, Pencil, Flag, MessageCircle } from "lucide-react";

export default function MemoryPanel({
  memory, currentUserId, onClose, onChanged, onDeleted, nearby, onOpenNearby,
}: {
  memory: Memory & { comments_enabled?: boolean; comment_replies_enabled?: boolean; show_likes_count?: boolean };
  currentUserId: string | null;
  onClose: () => void;
  onChanged: () => void;
  onDeleted: () => void;
  nearby?: Array<Memory & { dist?: number; thumb_url?: string | null }>;
  onOpenNearby?: (m: Memory) => void;
}) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [liking, setLiking] = useState(false);
  const [liked, setLiked] = useState(!!memory.liked_by_me);
  const [likesCount, setLikesCount] = useState(memory.likes_count ?? 0);
  const [editing, setEditing] = useState(false);
  const [editingComment, setEditingComment] = useState<string | null>(null);
  const [commentBody, setCommentBody] = useState("");
  const [title, setTitle] = useState(memory.title);
  const [description, setDescription] = useState(memory.description || "");
  const [visibility, setVisibility] = useState(memory.visibility);
  const [memoryDate, setMemoryDate] = useState(memory.memory_date);
  const [showLikes, setShowLikes] = useState(memory.show_likes_count !== false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const isOwner = currentUserId === memory.user_id;

  useEffect(() => {
    setLiked(!!memory.liked_by_me);
    setLikesCount(memory.likes_count ?? 0);
    setTitle(memory.title);
    setDescription(memory.description || "");
    setVisibility(memory.visibility);
    setMemoryDate(memory.memory_date);
    setShowLikes(memory.show_likes_count !== false);
  }, [memory]);

  const loadComments = async () => {
    const r = await fetch(`/api/souvenirs/${memory.id}/comments`, { cache: "no-store" });
    if (r.ok) {
      const d = await r.json();
      setComments(d.comments || []);
    }
  };
  useEffect(() => { loadComments(); }, [memory.id]);

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    setLoading(true);
    const r = await fetch(`/api/souvenirs/${memory.id}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ body, parent_id: replyTo }),
    });
    setLoading(false);
    if (r.ok) { setBody(""); setReplyTo(null); loadComments(); onChanged(); }
    else { const d = await r.json().catch(()=>({})); setMsg(d.error || "Erreur"); setTimeout(()=>setMsg(null),2500); }
  };

  const toggleLike = async () => {
    setLiking(true);
    const r = await fetch(`/api/souvenirs/${memory.id}/like`, { method: liked ? "DELETE" : "POST" });
    setLiking(false);
    if (r.ok) {
      const d = await r.json();
      setLiked(d.liked);
      setLikesCount(d.likes_count);
    }
  };

  const saveEdit = async () => {
    const r = await fetch(`/api/souvenirs/${memory.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description, visibility, memory_date: memoryDate, show_likes_count: showLikes }),
    });
    if (r.ok) { setEditing(false); onChanged(); setMsg("Souvenir mis à jour."); setTimeout(()=>setMsg(null), 2000); }
    else { const d = await r.json().catch(()=>({})); setMsg(d.error || "Erreur lors de la mise à jour."); }
  };

  const remove = async () => {
    if (!confirm("Supprimer ce souvenir ? Cette action est définitive.")) return;
    const r = await fetch(`/api/souvenirs/${memory.id}`, { method: "DELETE" });
    if (r.ok) onDeleted();
  };

  const deleteComment = async (id: string) => {
    const r = await fetch(`/api/souvenirs/${memory.id}/comments?commentId=${id}`, { method: "DELETE" });
    if (r.ok) { loadComments(); onChanged(); }
  };

  const saveComment = async (id: string) => {
    const r = await fetch(`/api/souvenirs/${memory.id}/comments?commentId=${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: commentBody }),
    });
    if (r.ok) { setEditingComment(null); loadComments(); }
  };

  const report = async () => {
    const reason = prompt("Pourquoi signalez-vous ce souvenir ?");
    if (!reason) return;
    const r = await fetch("/api/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ memory_id: memory.id, reason }) });
    setMsg(r.ok ? "Signalement envoyé. Merci." : "Impossible d'envoyer le signalement.");
    setTimeout(()=>setMsg(null), 2500);
  };

  const roots = comments.filter((c) => !c.parent_id);

  return (
    <aside className="drawer glass">
      <div className="drawer-header">
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6, flexWrap: "wrap" }}>
            <span className={`pill ${memory.visibility === "public" ? "pill-public" : "pill-private"}`}>
              {memory.visibility === "public" ? "Public" : "Privé"}
            </span>
            <span className="muted" style={{ fontSize: 12 }}>{new Date(memory.memory_date).toLocaleDateString("fr-FR")}</span>
          </div>
          {editing ? (
            <input value={title} onChange={(e) => setTitle(e.target.value)} style={{ fontSize: 20, fontWeight: 700, width: "100%" }} />
          ) : (
            <h2 className="drawer-title" style={{ wordBreak: "break-word" }}>{memory.title}</h2>
          )}
          <p className="muted" style={{ margin: "6px 0 0", fontSize: 13 }}>
            Par @{memory.author?.username || "utilisateur"} · {memory.latitude.toFixed(4)}, {memory.longitude.toFixed(4)}
          </p>
        </div>
        <button className="btn btn-ghost" onClick={onClose} aria-label="Fermer"><X size={18} /></button>
      </div>

      {msg && <div className="success" style={{ marginBottom: 12 }}>{msg}</div>}

      {memory.memory_photos && memory.memory_photos.length > 0 && (
        <div className="photo-grid" style={{ marginBottom: 14 }}>
          {memory.memory_photos.map((p) => (
            <button key={p.id} className="btn" style={{ padding: 0, overflow: "hidden" }} onClick={() => setLightbox(p.url || null)}>
              <img className="photo-thumb" src={p.url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}

      {editing ? (
        <div className="stack" style={{ marginBottom: 14 }}>
          <div className="field"><label>Description</label><textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} /></div>
          <div className="field-row">
            <div className="field"><label>Date</label><input type="date" value={memoryDate} onChange={(e) => setMemoryDate(e.target.value)} /></div>
            <div className="field"><label>Confidentialité</label><select value={visibility} onChange={(e) => setVisibility(e.target.value as any)}><option value="private">Privé</option><option value="public">Public</option></select></div>
          </div>
          {isOwner && (
            <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input type="checkbox" checked={showLikes} onChange={(e) => setShowLikes(e.target.checked)} />
              Afficher le nombre de likes
            </label>
          )}
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn btn-primary btn-sm" onClick={saveEdit}>Enregistrer</button>
            <button className="btn btn-sm" onClick={() => setEditing(false)}>Annuler</button>
          </div>
        </div>
      ) : (
        memory.description && <p style={{ marginTop: 0, lineHeight: 1.65, whiteSpace: "pre-wrap" }}>{memory.description}</p>
      )}

      <div style={{ display: "flex", gap: 8, alignItems: "center", margin: "14px 0", flexWrap: "wrap" }}>
        <button className="btn btn-sm" onClick={toggleLike} disabled={liking} style={{ color: liked ? "#fda4af" : undefined }}>
          <Heart size={15} fill={liked ? "currentColor" : "none"} /> {likesCount !== null ? likesCount : "—"}
        </button>
        {isOwner && !editing && <button className="btn btn-sm" onClick={() => setEditing(true)}><Pencil size={14} /> Modifier</button>}
        {isOwner && <button className="btn btn-sm btn-danger" onClick={remove}><Trash2 size={14} /> Supprimer</button>}
        {!isOwner && <button className="btn btn-sm btn-ghost" onClick={report}><Flag size={14} /> Signaler</button>}
      </div>

      <hr style={{ border: 0, borderTop: "1px solid rgba(255,255,255,0.08)", margin: "14px 0" }} />
      <h3 style={{ margin: "0 0 10px", fontSize: 16 }}>Commentaires</h3>

      {memory.comments_enabled === false ? (
        <p className="muted">Les commentaires sont désactivés pour ce souvenir.</p>
      ) : (
        <>
          <div style={{ marginBottom: 12 }}>
            {roots.length === 0 && <p className="muted" style={{ fontSize: 14 }}>Aucun commentaire.</p>}
            {roots.map((c) => (
              <div key={c.id}>
                <div className="comment">
                  <div className="comment-head">
                    <span>@{c.author?.username || "utilisateur"} · {new Date(c.created_at).toLocaleString("fr-FR")}</span>
                    <span style={{ display: "flex", gap: 8 }}>
                      {memory.comment_replies_enabled && <button className="btn-ghost" style={{ padding: 0 }} onClick={() => setReplyTo(c.id)} title="Répondre"><MessageCircle size={13} /></button>}
                      {c.user_id === currentUserId && <button className="btn-ghost" style={{ padding: 0 }} onClick={() => { setEditingComment(c.id); setCommentBody(c.body); }} title="Modifier"><Pencil size={13} /></button>}
                      {c.user_id === currentUserId && <button className="btn-ghost" style={{ padding: 0 }} onClick={() => deleteComment(c.id)} title="Supprimer"><Trash2 size={13} /></button>}
                    </span>
                  </div>
                  {editingComment === c.id ? (
                    <div style={{ display: "flex", gap: 8 }}>
                      <input value={commentBody} onChange={(e) => setCommentBody(e.target.value)} style={{ flex: 1 }} />
                      <button className="btn btn-sm" onClick={() => saveComment(c.id)}>OK</button>
                    </div>
                  ) : <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.55 }}>{c.body}</div>}
                </div>
                {comments.filter((r) => r.parent_id === c.id).map((r) => (
                  <div key={r.id} className="comment" style={{ paddingLeft: 20 }}>
                    <div className="comment-head">
                      <span>↳ @{r.author?.username || "utilisateur"} · {new Date(r.created_at).toLocaleString("fr-FR")}</span>
                      {r.user_id === currentUserId && <button className="btn-ghost" style={{ padding: 0 }} onClick={() => deleteComment(r.id)}><Trash2 size={13} /></button>}
                    </div>
                    <div style={{ whiteSpace: "pre-wrap" }}>{r.body}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>

          {replyTo && <div className="pill" style={{ marginBottom: 8 }}>Réponse à un commentaire <button className="btn-ghost" onClick={() => setReplyTo(null)}>×</button></div>}
          <form onSubmit={submitComment} style={{ display: "flex", gap: 8 }}>
            <input value={body} onChange={(e) => setBody(e.target.value)} placeholder="Écrire un commentaire..." style={{ flex: 1 }} maxLength={2000} />
            <button className="btn btn-primary" type="submit" disabled={loading || !body.trim()} aria-label="Envoyer"><Send size={16} /></button>
          </form>
        </>
      )}

      {nearby && nearby.length > 0 && (
        <div style={{ marginTop: 18, paddingTop: 14, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
          <h3 style={{ margin: "0 0 10px", fontSize: 15 }}>Souvenirs à proximité</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {nearby.map((n) => (
              <button key={n.id} className="btn" style={{ justifyContent: "flex-start", gap: 10, padding: 8 }} onClick={() => onOpenNearby?.(n)}>
                {n.thumb_url ? <img src={n.thumb_url} alt="" style={{ width: 42, height: 42, objectFit: "cover", borderRadius: 8 }} /> : <div style={{ width: 42, height: 42, borderRadius: 8, background: "rgba(255,255,255,0.08)" }} />}
                <div style={{ textAlign: "left", overflow: "hidden" }}>
                  <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden" }}>{n.title}</div>
                  <div className="muted" style={{ fontSize: 11 }}>{n.dist !== undefined ? `${n.dist < 1 ? Math.round(n.dist*1000)+" m" : n.dist.toFixed(1)+" km"}` : ""}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {lightbox && (
        <div onClick={() => setLightbox(null)} style={{ position: "fixed", inset: 0, zIndex: 100, background: "rgba(0,0,0,0.9)", display: "grid", placeItems: "center", cursor: "zoom-out" }}>
          <img src={lightbox} alt="Photo du souvenir" style={{ maxWidth: "92vw", maxHeight: "90vh", objectFit: "contain", borderRadius: 12 }} />
        </div>
      )}
    </aside>
  );
}
