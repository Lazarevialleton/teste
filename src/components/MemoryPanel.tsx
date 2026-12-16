"use client";

import { useEffect, useState, useRef } from "react";
import type { Memory, Comment } from "@/lib/types";
import { Send, Trash2, X, Pencil, Flag, MessageCircle, MapPin, Map, Heart, Reply, ChevronRight } from "lucide-react";
import LikeHeart from "@/components/LikeHeart";

type M = Memory & { comments_enabled?: boolean; comment_replies_enabled?: boolean; show_likes_count?: boolean; thumb_url?: string | null; dist?: number; audio_url?: string | null; location_name?: string };

const locationCache: Record<string, { city: string; country: string }> = {};

async function getLocationName(lat: number, lng: number): Promise<{ city: string; country: string } | null> {
  const key = `${lat.toFixed(4)},${lng.toFixed(4)}`;
  if (key in locationCache) return locationCache[key];
  try {
    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=jsonv2&accept-language=fr&zoom=10`, {
      headers: { "Accept-Language": "fr" },
    });
    const data = await r.json();
    const city = data.address?.city || data.address?.town || data.address?.village || data.address?.municipality || data.address?.county || "";
    const country = data.address?.country || "";
    const result = city || country ? { city, country } : null;
    if (result) locationCache[key] = result;
    return result;
  } catch {
    return null;
  }
}

export default function MemoryPanel({
  memory, currentUserId, onClose, onChanged, onDeleted, nearby, onOpenNearby, feed, onBackToMap,
}: {
  memory: M;
  currentUserId: string | null;
  onClose: () => void;
  onChanged: () => void;
  onDeleted: () => void;
  nearby?: M[];
  onOpenNearby?: (m: Memory) => void;
  feed?: M[];
  onBackToMap?: () => void;
}) {
  const list: M[] = [memory, ...(feed || []).filter((m) => m.id !== memory.id)];
  const isInFeedMode = list.length > 1;

  return (
    <div className="memory-modal" role="dialog" aria-modal="true">
      <div className="memory-modal-backdrop" onClick={onClose} />
      <div className="memory-modal-sheet glass">
        <div className="memory-modal-top">
          <div className="muted" style={{ fontSize: 13 }}>{list.length > 1 ? `${list.length} arts` : "Art"}</div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {isInFeedMode && onBackToMap && (
              <button className="btn btn-ghost btn-sm" onClick={onBackToMap} aria-label="Retour à la carte" style={{ marginRight: 8 }}>
                <Map size={16} /> Carte
              </button>
            )}
            <button className="btn btn-ghost" onClick={onClose} aria-label="Fermer"><X size={20} /></button>
          </div>
        </div>
        <div className="memory-feed">
          {list.map((m, idx) => (
            <MemoryCard
              key={m.id}
              memory={m}
              currentUserId={currentUserId}
              expanded={idx === 0}
              onChanged={onChanged}
              onDeleted={onDeleted}
              onOpenNearby={onOpenNearby}
              nearby={idx === 0 ? nearby : undefined}
              onBackToMap={onBackToMap}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function MemoryCard({ memory, currentUserId, expanded, onChanged, onDeleted, onOpenNearby, nearby, onBackToMap }: {
  memory: M; currentUserId: string | null; expanded: boolean; onChanged: () => void; onDeleted: () => void; onOpenNearby?: (m: Memory) => void; nearby?: M[]; onBackToMap?: () => void;
}) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(memory.title);
  const [description, setDescription] = useState(memory.description || "");
  const [visibility, setVisibility] = useState(memory.visibility);
  const [memoryDate, setMemoryDate] = useState(memory.memory_date);
  const [showLikes, setShowLikes] = useState(memory.show_likes_count !== false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [openComments, setOpenComments] = useState(expanded);
  const [locationName, setLocationName] = useState<string>("");
  const [shareUsers, setShareUsers] = useState<string[]>([]);
  const [shareGroups, setShareGroups] = useState<string[]>([]);
  const [friends, setFriends] = useState<Array<{id: string; username: string; display_name: string | null}>>([]);
  const [groups, setGroups] = useState<Array<{id: string; name: string}>>([]);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [commentLikes, setCommentLikes] = useState<Record<string, { count: number; liked: boolean }>>({});
  const commentListRef = useRef<HTMLDivElement>(null);

  const isOwner = currentUserId === memory.user_id;

  useEffect(() => {
    setTitle(memory.title); setDescription(memory.description || ""); setVisibility(memory.visibility);
    setMemoryDate(memory.memory_date); setShowLikes(memory.show_likes_count !== false);
    if (!memory.location_name) {
      getLocationName(memory.latitude, memory.longitude).then(loc => {
        if (loc) setLocationName(`${loc.city}${loc.city && loc.country ? ", " : ""}${loc.country}`);
      });
    } else {
      setLocationName(memory.location_name);
    }
  }, [memory]);

  useEffect(() => {
    if (isOwner && memory.visibility === "private") {
      fetch("/api/friends?accepted=1").then(r => r.json()).then(d => setFriends(d.friends || [])).catch(() => {});
      fetch("/api/groups").then(r => r.json()).then(d => setGroups(d.groups || [])).catch(() => {});
    }
  }, [isOwner, memory.visibility]);

  const loadComments = async () => {
    const r = await fetch(`/api/souvenirs/${memory.id}/comments`, { cache: "no-store" });
    if (r.ok) { const d = await r.json(); setComments(d.comments || []); }
  };
  useEffect(() => { if (openComments) loadComments(); }, [memory.id, openComments]);

  const loadCommentLikes = async () => {
    const commentIds = comments.map(c => c.id);
    if (commentIds.length === 0) return;
    try {
      const r = await fetch(`/api/comments/likes?ids=${commentIds.join(",")}`, { cache: "no-store" });
      if (r.ok) {
        const d = await r.json();
        setCommentLikes(d.likes || {});
      }
    } catch {}
  };
  useEffect(() => { loadCommentLikes(); }, [comments]);

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    setLoading(true);
    const r = await fetch(`/api/souvenirs/${memory.id}/comments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body }) });
    setLoading(false);
    if (r.ok) { setBody(""); loadComments(); onChanged(); }
    else { const d = await r.json().catch(()=>({})); setMsg(d.error || "Erreur"); setTimeout(()=>setMsg(null),2500); }
  };

  const submitReply = async (parentId: string) => {
    if (!replyBody.trim()) return;
    setLoading(true);
    const r = await fetch(`/api/souvenirs/${memory.id}/comments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: replyBody, parent_id: parentId }) });
    setLoading(false);
    if (r.ok) { setReplyingTo(null); setReplyBody(""); loadComments(); onChanged(); }
    else { const d = await r.json().catch(()=>({})); setMsg(d.error || "Erreur"); setTimeout(()=>setMsg(null),2500); }
  };

  const saveEdit = async () => {
    const r = await fetch(`/api/souvenirs/${memory.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, description, visibility, memory_date: memoryDate, show_likes_count: showLikes, share_users: shareUsers, share_groups: shareGroups }) });
    if (r.ok) { setEditing(false); onChanged(); setMsg("Art mis à jour."); setTimeout(()=>setMsg(null), 2000); }
    else { const d = await r.json().catch(()=>({})); setMsg(d.error || "Erreur."); }
  };
  const remove = async () => { if (!confirm("Supprimer cet art ?")) return; const r = await fetch(`/api/souvenirs/${memory.id}`, { method: "DELETE" }); if (r.ok) onDeleted(); };
  const deleteComment = async (id: string) => { const r = await fetch(`/api/souvenirs/${memory.id}/comments?commentId=${id}`, { method: "DELETE" }); if (r.ok) { loadComments(); onChanged(); } };
  const report = async () => { const reason = prompt("Pourquoi signalez-vous ce souvenir ?"); if (!reason) return; const r = await fetch("/api/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ memory_id: memory.id, reason }) }); setMsg(r.ok ? "Signalement envoyé. Merci." : "Impossible d'envoyer le signalement."); setTimeout(()=>setMsg(null), 2500); };

  const triggerCommentLike = async (commentId: string) => {
    const current = commentLikes[commentId] || { count: 0, liked: false };
    const newLiked = !current.liked;
    const newCount = newLiked ? current.count + 1 : Math.max(0, current.count - 1);
    setCommentLikes(prev => ({ ...prev, [commentId]: { count: newCount, liked: newLiked } }));
    try { await fetch(`/api/comments/${commentId}/like`, { method: newLiked ? "POST" : "DELETE" }); } catch {}
  };

  const photos = memory.memory_photos || [];
  const hero = photos[0]?.url;

  return (
    <article className="memory-card-feed">
      {hero && (
        <button className="memory-hero" onClick={() => setLightbox(hero)}>
          <img src={hero} alt={memory.title} />
        </button>
      )}
      {photos.length > 1 && (
        <div className="memory-thumbs">
          {photos.slice(1).map((p) => (
            <button key={p.id} className="memory-thumb-btn" onClick={() => setLightbox(p.url || null)}>
              <img src={p.url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
      <div className="memory-card-body">
        {msg && <div className="success" style={{ marginBottom: 10 }}>{msg}</div>}
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8, flexWrap: "wrap" }}>
          <span className={`pill ${memory.visibility === "public" ? "pill-public" : "pill-private"}`}>{memory.visibility === "public" ? "Public" : "Privé"}</span>
          <span className="muted" style={{ fontSize: 12 }}>{new Date(memory.memory_date).toLocaleDateString("fr-FR")}</span>
          {locationName && <span className="muted" style={{ fontSize: 12, display: "inline-flex", alignItems: "center", gap: 4 }}><MapPin size={12} /> {locationName}</span>}
        </div>
        {editing ? (
          <div className="stack" style={{ marginBottom: 10 }}>
            <input value={title} onChange={(e) => setTitle(e.target.value)} style={{ fontSize: 20, fontWeight: 700 }} />
            <textarea rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
            <div className="field-row">
              <input type="date" value={memoryDate} onChange={(e) => setMemoryDate(e.target.value)} />
              <select value={visibility} onChange={(e) => setVisibility(e.target.value as any)}><option value="private">Privé</option><option value="public">Public</option></select>
            </div>
            <label style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={showLikes} onChange={(e) => setShowLikes(e.target.checked)} /> Afficher le nombre de likes</label>
            {visibility === "private" && (friends.length > 0 || groups.length > 0) && (
              <div className="field" style={{ padding: 12, border: "1px solid var(--panel-border)", borderRadius: 12, marginTop: 8 }}>
                <label style={{ marginBottom: 8, display: "block" }}>Partager avec (optionnel)</label>
                <p className="muted" style={{ fontSize: 12, marginTop: 0 }}>Seuls toi et les personnes/groupes sélectionnés verront cet art.</p>
                {friends.length > 0 && (
                  <div style={{ marginBottom: 10 }}>
                    <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>Amis</div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      {friends.map((f) => (
                        <button type="button" key={f.id} className="pill" onClick={() => setShareUsers(prev => prev.includes(f.id) ? prev.filter(x => x !== f.id) : [...prev, f.id])}
                          style={{ borderColor: shareUsers.includes(f.id) ? "#7dd3fc" : undefined, color: shareUsers.includes(f.id) ? "#7dd3fc" : undefined }}>
                          @{f.username}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {groups.length > 0 && (
                  <div>
                    <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>Groupes</div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                      {groups.map((g) => (
                        <button type="button" key={g.id} className="pill" onClick={() => setShareGroups(prev => prev.includes(g.id) ? prev.filter(x => x !== g.id) : [...prev, g.id])}
                          style={{ borderColor: shareGroups.includes(g.id) ? "#c4b5fd" : undefined, color: shareGroups.includes(g.id) ? "#c4b5fd" : undefined }}>
                          {g.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            <div style={{ display: "flex", gap: 8 }}><button className="btn btn-primary btn-sm" onClick={saveEdit}>Enregistrer</button><button className="btn btn-sm" onClick={() => setEditing(false)}>Annuler</button></div>
          </div>
        ) : (
          <>
            <h2 className="memory-title">{memory.title}</h2>
            <p className="muted" style={{ margin: "4px 0 10px", fontSize: 13 }}>Par @{memory.author?.username || "utilisateur"}</p>
            {memory.description && <p style={{ marginTop: 0, lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{memory.description}</p>}
            {memory.audio_url && <div style={{ marginTop: 12 }}><p className="muted" style={{ margin: "0 0 6px", fontSize: 12 }}>Ambiance sonore</p><audio controls preload="none" src={memory.audio_url} style={{ width: "100%" }} /></div>}
          </>
        )}

        <div style={{ display: "flex", gap: 8, alignItems: "center", margin: "12px 0", flexWrap: "wrap" }}>
          <LikeHeart memoryId={memory.id} initialLiked={!!memory.liked_by_me} initialCount={memory.likes_count ?? null} onChanged={onChanged} />
          {onBackToMap && (
            <button className="btn btn-sm" onClick={onBackToMap} title="Voir sur la carte"><Map size={14} /> Carte</button>
          )}
          <button className="btn btn-sm" onClick={() => setOpenComments((v) => !v)}><MessageCircle size={15} /> Commentaires</button>
          {isOwner && !editing && <button className="btn btn-sm" onClick={() => setEditing(true)}><Pencil size={14} /> Modifier</button>}
          {isOwner && <button className="btn btn-sm btn-danger" onClick={remove}><Trash2 size={14} /></button>}
          {!isOwner && <button className="btn btn-sm btn-ghost" onClick={report}><Flag size={14} /></button>}
        </div>

        {openComments && (
          <div ref={commentListRef} className="comments-section" style={{ marginTop: 16 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>Commentaires</h3>
              <span className="muted" style={{ fontSize: 12 }}>{comments.length}</span>
            </div>
            {comments.length === 0 && <p className="muted" style={{ fontSize: 14, textAlign: "center", padding: "20px 0" }}>Aucun commentaire. Soyez le premier !</p>}
            <div className="comments-list">
              {comments.filter(c=>!c.parent_id).map((c) => (
                <CommentThread key={c.id} comment={c} allComments={comments} currentUserId={currentUserId} memoryId={memory.id}
                  onDelete={deleteComment} onReply={setReplyingTo} onLike={triggerCommentLike}
                  likeData={commentLikes[c.id]} allLikes={commentLikes} />
              ))}
            </div>
            {replyingTo && (
              <div className="reply-form" style={{ marginTop: 12, padding: 12, background: "rgba(124,58,237,0.08)", border: "1px solid rgba(124,58,237,0.2)", borderRadius: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <span className="muted" style={{ fontSize: 13 }}>Réponse à @{comments.find(c => c.id === replyingTo)?.author?.username}</span>
                  <button className="btn btn-ghost btn-sm" onClick={() => setReplyingTo(null)}><X size={14} /></button>
                </div>
                <form onSubmit={(e) => { e.preventDefault(); submitReply(replyingTo!); }} style={{ display: "flex", gap: 8 }}>
                  <input value={replyBody} onChange={(e) => setReplyBody(e.target.value)} placeholder="Écrire une réponse..." style={{ flex: 1 }} maxLength={2000} />
                  <button className="btn btn-primary" type="submit" disabled={loading || !replyBody.trim()}><Send size={16} /></button>
                </form>
              </div>
            )}
            <form onSubmit={submitComment} style={{ display: "flex", gap: 8, marginTop: 16 }}>
              <input value={body} onChange={(e) => setBody(e.target.value)} placeholder="Écrire un commentaire..." style={{ flex: 1 }} maxLength={2000} />
              <button className="btn btn-primary" type="submit" disabled={loading || !body.trim()} aria-label="Envoyer"><Send size={16} /></button>
            </form>
          </div>
        )}

        {nearby && nearby.length > 0 && (
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
            <div className="muted" style={{ fontSize: 12, marginBottom: 8 }}>À proximité / autres souvenirs</div>
            <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
              {nearby.map((n) => (
                <button key={n.id} className="nearby-chip" onClick={() => onOpenNearby?.(n)}>
                  {n.thumb_url ? <img src={n.thumb_url} alt="" /> : <div className="nearby-empty">📍</div>}
                  <span>{n.title}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {lightbox && (
        <div onClick={() => setLightbox(null)} style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(0,0,0,0.92)", display: "grid", placeItems: "center", cursor: "zoom-out" }}>
          <img src={lightbox} alt="Photo du souvenir" style={{ maxWidth: "94vw", maxHeight: "92vh", objectFit: "contain", borderRadius: 10 }} />
        </div>
      )}
    </article>
  );
}

function CommentThread({ comment, allComments, currentUserId, memoryId, onDelete, onReply, onLike, likeData, allLikes }: {
  comment: Comment; allComments: Comment[]; currentUserId: string | null; memoryId: string; onDelete: (id: string) => void; onReply: (id: string) => void; onLike: (id: string) => void; likeData?: { count: number; liked: boolean }; allLikes?: Record<string, { count: number; liked: boolean }>;
}) {
  const [showReplies, setShowReplies] = useState(false);
  const replies = allComments.filter(c => c.parent_id === comment.id);
  const likeCount = likeData?.count || 0;
  const liked = likeData?.liked || false;
  const isAuthor = currentUserId === comment.user_id;
  const vibrationSupported = useRef(false);
  useEffect(() => { vibrationSupported.current = "vibrate" in navigator; }, []);

  const handleLike = () => {
    if (vibrationSupported.current) { try { navigator.vibrate?.([8, 4, 8]); } catch {} }
    onLike(comment.id);
  };

  return (
    <div className="comment-thread" style={{ marginBottom: 16 }}>
      <div className="comment" style={{ padding: "12px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
        <div className="comment-head" style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 12, color: "var(--muted)", marginBottom: 6, flexWrap: "wrap" }}>
          <span>@{comment.author?.username || "utilisateur"} · {new Date(comment.created_at).toLocaleString("fr-FR")}</span>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <button className={`comment-like-btn ${liked ? "liked" : ""}`} onClick={handleLike} aria-label={liked ? "Retirer le like" : "Liker"}>
              <Heart size={14} style={{ fill: liked ? "#ef4444" : "none", stroke: liked ? "#ef4444" : "var(--muted)" }} />
              {likeCount > 0 && <span style={{ fontSize: 11, color: liked ? "#ef4444" : "var(--muted)" }}>{likeCount}</span>}
            </button>
            {comment.parent_id && (
              <button className="btn-ghost" style={{ padding: "2px 6px", fontSize: 11 }} onClick={() => {}}>Réponse</button>
            )}
            {isAuthor && <button className="btn-ghost" style={{ padding: 0 }} onClick={() => onDelete(comment.id)}><Trash2 size={13} /></button>}
          </div>
        </div>
        <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>{comment.body}</div>
        {replies.length > 0 && (
          <div style={{ marginTop: 8, marginLeft: 16, borderLeft: "2px solid rgba(140,170,255,0.15)", paddingLeft: 12 }}>
            <button className="btn btn-ghost btn-sm" style={{ marginBottom: 8, padding: "4px 10px", fontSize: 12 }} onClick={() => setShowReplies(!showReplies)}>
              <ChevronRight size={12} style={{ transform: showReplies ? "rotate(90deg)" : "rotate(0)" }} />
              {showReplies ? `Masquer les ${replies.length} réponse(s)` : `Afficher les ${replies.length} réponse(s)`}
            </button>
            {showReplies && (
              <div className="replies-list">
                {replies.map((r) => (
                  <CommentThread key={r.id} comment={r} allComments={allComments} currentUserId={currentUserId} memoryId={memoryId}
                    onDelete={onDelete} onReply={onReply} onLike={onLike} likeData={allLikes?.[r.id]} allLikes={allLikes} />
                ))}
              </div>
            )}
          </div>
        )}
        {comment.parent_id === null && (
          <button className="btn btn-ghost btn-sm" style={{ marginTop: 8, padding: "6px 12px", fontSize: 12 }} onClick={() => onReply(comment.id)}>
            <Reply size={13} /> Répondre
          </button>
        )}
      </div>
    </div>
  );
}