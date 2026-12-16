"use client";

import { useEffect, useState } from "react";
import { X, ImagePlus, Camera } from "lucide-react";

type Friend = { id: string; username: string; display_name: string | null };
type Group = { id: string; name: string };

export default function CreateMemoryPanel({
  lat, lng, onClose, onCreated,
}: { lat: number; lng: number; onClose: () => void; onCreated: () => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [memoryDate, setMemoryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [visibility, setVisibility] = useState<"public" | "private">("private");
  const [files, setFiles] = useState<File[]>([]);
  const [audio, setAudio] = useState<File | null>(null);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [shareUsers, setShareUsers] = useState<string[]>([]);
  const [shareGroups, setShareGroups] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/friends?accepted=1").then(r => r.json()).then(d => setFriends(d.friends || [])).catch(() => {});
    fetch("/api/groups").then(r => r.json()).then(d => setGroups(d.groups || [])).catch(() => {});
  }, []);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const next = [...files, ...Array.from(list).filter(f => f.type.startsWith("image/"))].slice(0, 12);
    setFiles(next);
  };

  const removeFile = (idx: number) => setFiles(files.filter((_, i) => i !== idx));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const fd = new FormData();
    fd.set("title", title);
    fd.set("description", description);
    fd.set("memory_date", memoryDate);
    fd.set("latitude", String(lat));
    fd.set("longitude", String(lng));
    fd.set("visibility", visibility);
    fd.set("share_users", JSON.stringify(shareUsers));
    fd.set("share_groups", JSON.stringify(shareGroups));
    files.forEach((f) => fd.append("photos", f));
    if (audio) fd.set("audio", audio);
    const res = await fetch("/api/souvenirs", { method: "POST", body: fd });
    const data = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(data.error || "Impossible de publier le souvenir.");
      return;
    }
    onCreated();
  };

  const toggle = (list: string[], v: string, set: (v: string[]) => void) => {
    set(list.includes(v) ? list.filter(x => x !== v) : [...list, v]);
  };

  return (
    <aside className="drawer glass">
      <div className="drawer-header">
        <div>
          <p className="muted" style={{ margin: 0, fontSize: 12 }}>Nouveau souvenir</p>
          <h2 className="drawer-title">Poser un souvenir</h2>
          <p className="muted" style={{ margin: "6px 0 0", fontSize: 13 }}>{lat.toFixed(5)}, {lng.toFixed(5)}</p>
        </div>
        <button className="btn btn-ghost" onClick={onClose} aria-label="Fermer"><X size={18} /></button>
      </div>

      {error && <div className="error" style={{ marginBottom: 12 }}>{error}</div>}

      <form className="stack" onSubmit={submit}>
        <div className="field">
          <label htmlFor="title">Titre du souvenir</label>
          <input id="title" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex: Coucher de soleil à Lisbonne" />
        </div>

        <div className="field">
          <label>Musique / ambiance (optionnel)</label>
          <input className="audio-input" type="file" accept="audio/*" onChange={(e) => setAudio(e.target.files?.[0] || null)} />
        </div>

        <div className="field">
          <label>Photos</label>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
            <label className="btn btn-sm" style={{ cursor: "pointer" }}>
              <ImagePlus size={15} /> Galerie / fichiers
              <input type="file" accept="image/*" multiple onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} style={{ display: "none" }} />
            </label>
            <label className="btn btn-sm" style={{ cursor: "pointer" }}>
              <Camera size={15} /> Prendre une photo
              <input type="file" accept="image/*" capture="environment" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} style={{ display: "none" }} />
            </label>
          </div>
          {files.length > 0 && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {files.map((f, i) => (
                <div key={i} style={{ position: "relative" }}>
                  <img src={URL.createObjectURL(f)} alt="" style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 10, border: "1px solid rgba(255,255,255,0.15)" }} />
                  <button type="button" onClick={() => removeFile(i)} style={{ position: "absolute", top: -6, right: -6, width: 22, height: 22, borderRadius: "50%", border: "none", background: "#fb7185", color: "#fff", cursor: "pointer", fontSize: 12 }}>×</button>
                </div>
              ))}
            </div>
          )}
          <p className="muted" style={{ fontSize: 12, marginTop: 6 }}>{files.length}/12 photo(s)</p>
        </div>

        <div className="field">
          <label htmlFor="description">Description</label>
          <textarea id="description" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Racontez ce moment..." />
        </div>

        <div className="field-row">
          <div className="field">
            <label htmlFor="date">Date du souvenir</label>
            <input id="date" type="date" required value={memoryDate} onChange={(e) => setMemoryDate(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="visibility">Confidentialité</label>
            <select id="visibility" value={visibility} onChange={(e) => setVisibility(e.target.value as any)}>
              <option value="private">Privé</option>
              <option value="public">Public (utilisateurs connectés)</option>
            </select>
          </div>
        </div>

        {visibility === "private" && (
          <div className="field" style={{ padding: 12, border: "1px solid var(--panel-border)", borderRadius: 12 }}>
            <label style={{ marginBottom: 8 }}>Partager avec (optionnel)</label>
            <p className="muted" style={{ fontSize: 12, marginTop: 0 }}>Seuls vous et les personnes/groupes sélectionnés verront ce souvenir.</p>
            {friends.length > 0 && (
              <div style={{ marginBottom: 10 }}>
                <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>Amis</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {friends.map((f) => (
                    <button type="button" key={f.id} className="pill" onClick={() => toggle(shareUsers, f.id, setShareUsers)}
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
                    <button type="button" key={g.id} className="pill" onClick={() => toggle(shareGroups, g.id, setShareGroups)}
                      style={{ borderColor: shareGroups.includes(g.id) ? "#c4b5fd" : undefined, color: shareGroups.includes(g.id) ? "#c4b5fd" : undefined }}>
                      {g.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {friends.length === 0 && groups.length === 0 && (
              <p className="muted" style={{ fontSize: 13, margin: 0 }}>Aucun ami/groupe pour l’instant. Le souvenir restera visible par vous seul.</p>
            )}
          </div>
        )}

        <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
          <button type="button" className="btn" onClick={onClose} style={{ flex: 1 }}>Annuler</button>
          <button type="submit" className="btn btn-primary" disabled={loading} style={{ flex: 1 }}>
            {loading ? "Publication..." : "Publier le souvenir"}
          </button>
        </div>
      </form>
    </aside>
  );
}
