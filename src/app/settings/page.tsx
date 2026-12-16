"use client";

import { useEffect, useState } from "react";
import LogoTag from "@/components/LogoTag";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { MusicVolumeControl } from "@/components/BackgroundMusic";

export default function SettingsPage() {
  const router = useRouter();
  const [supabase] = useState(() => { try { return createClient(); } catch { return null; } });
  const [profile, setProfile] = useState<any>(null);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [showLikes, setShowLikes] = useState(true);
  const [commentsEnabled, setCommentsEnabled] = useState(true);
  const [repliesEnabled, setRepliesEnabled] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [friendQuery, setFriendQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [friendships, setFriendships] = useState<any[]>([]);
  const [friends, setFriends] = useState<any[]>([]);
  const [userId, setUserId] = useState("");
  const [groups, setGroups] = useState<any[]>([]);
  const [newGroup, setNewGroup] = useState("");
  const [memberPick, setMemberPick] = useState<Record<string, string>>({});
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [tab, setTab] = useState<"profil" | "amis" | "securite" | "compte">("profil");

  const load = async () => {
    const pRes = await fetch("/api/profile", { cache: "no-store" });
    if (pRes.status === 401) { router.push("/login"); return; }
    const p = await pRes.json().catch(() => ({}));
    setProfile(p.profile); setEmail(p.email || "");
    setUsername(p.profile?.username || ""); setDisplayName(p.profile?.display_name || ""); setBio(p.profile?.bio || "");
    setShowLikes(p.profile?.show_likes_count !== false);
    setCommentsEnabled(p.profile?.comments_enabled !== false);
    setRepliesEnabled(p.profile?.comment_replies_enabled === true);
    setAvatarPreview(p.profile?.avatar_url || null);
    const fRes = await fetch("/api/friends", { cache: "no-store" });
    const f = await fRes.json().catch(() => ({}));
    setFriendships(f.friendships || []); setFriends(f.friends || []); setUserId(f.userId || "");
    const gRes = await fetch("/api/groups", { cache: "no-store" });
    const g = await gRes.json().catch(() => ({}));
    setGroups(g.groups || []);
  };
  useEffect(() => { load(); }, []);

  const api = async (url: string, method: string, body: any) => {
    setMsg(null); setErr(null);
    const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const d = await r.json().catch(() => ({}));
    if (r.ok) { setMsg(d.message || "Enregistré."); return true; }
    setErr(d.error || "Erreur."); return false;
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await api("/api/profile", "PATCH", { username, display_name: displayName, bio, show_likes_count: showLikes, comments_enabled: commentsEnabled, comment_replies_enabled: repliesEnabled })) load();
  };

  const uploadAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file || !supabase) return;
    setMsg(null); setErr(null);
    const { data: { user } } = await supabase.auth.getUser(); if (!user) { setErr("Non connecté."); return; }
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${user.id}/avatar_${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type || "image/jpeg", upsert: true });
    if (error) { setErr("Impossible d'envoyer la photo de profil. Vérifiez que la migration Supabase (bucket avatars) est appliquée."); return; }
    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    setAvatarPreview(data.publicUrl);
    await api("/api/profile", "PATCH", { avatar_url: data.publicUrl });
    load();
  };

  const changePassword = async () => {
    if (newPassword.length < 8) { setErr("Le nouveau mot de passe doit faire au moins 8 caractères."); return; }
    if (newPassword !== confirmPassword) { setErr("La confirmation ne correspond pas."); return; }
    if (await api("/api/account/password", "PATCH", { current_password: currentPassword, new_password: newPassword })) {
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
    }
  };

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendQuery.trim()) return;
    const r = await fetch(`/api/friends?q=${encodeURIComponent(friendQuery.trim())}`);
    const d = await r.json().catch(() => ({}));
    setSearchResults(d.profiles || []);
  };
  const sendRequest = async (addressee_id: string) => {
    const r = await fetch("/api/friends", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ addressee_id }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(d.error || "Erreur"); return; }
    setMsg("Demande envoyée."); setSearchResults([]); setFriendQuery(""); load();
  };
  const respond = async (id: string, action: "accept" | "decline") => { await fetch("/api/friends/requests", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, action }) }); load(); };
  const removeFriendship = async (id: string) => { await fetch(`/api/friends/requests?id=${id}`, { method: "DELETE" }); load(); };
  const createGroup = async (e: React.FormEvent) => { e.preventDefault(); if (!newGroup.trim()) return; await fetch("/api/groups", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newGroup.trim() }) }); setNewGroup(""); load(); };
  const deleteGroup = async (id: string) => { await fetch(`/api/groups?id=${id}`, { method: "DELETE" }); load(); };
  const addMember = async (groupId: string) => { const memberId = memberPick[groupId]; if (!memberId) return; await fetch("/api/groups/members", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ group_id: groupId, member_id: memberId }) }); setMemberPick((p) => ({ ...p, [groupId]: "" })); load(); };
  const removeMember = async (groupId: string, memberId: string) => { await fetch(`/api/groups/members?group_id=${groupId}&member_id=${memberId}`, { method: "DELETE" }); load(); };

  const pendingIn = friendships.filter((f) => f.status === "pending" && f.addressee_id === userId);
  const accepted = friendships.filter((f) => f.status === "accepted");
  const usernameHint = (() => {
    if (!profile) return null;
    if (!profile.username_changed_at) return "1er changement immédiat, puis 20 jours entre deux changements.";
    const next = new Date(new Date(profile.username_changed_at).getTime() + 20 * 24 * 3600 * 1000);
    return next > new Date() ? `Prochain changement le ${next.toLocaleDateString("fr-FR")}.` : "Vous pouvez modifier votre pseudo.";
  })();

  const logout = async () => { if (!supabase) return; await supabase.auth.signOut(); router.push("/login"); router.refresh(); };

  return (
    <main className="page">
      <div className="page-inner" style={{ maxWidth: 860 }}>
        <div className="page-header">
          <div>
            <div className="brand" style={{ marginBottom: 10 }}><span className="brand-dot" /><LogoTag /></div>
            <h1 className="page-title">Réglages</h1>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link className="btn" href="/">← Globe</Link>
            <Link className="btn" href="/profile">Mon profil</Link>
            <button className="btn" onClick={logout}>Déconnexion</button>
          </div>
        </div>

        {msg && <div className="success" style={{ marginBottom: 12 }}>{msg}</div>}
        {err && <div className="error" style={{ marginBottom: 12 }}>{err}</div>}

        <nav className="settings-nav glass" style={{ marginBottom: 14 }}>
          <button className={tab === "profil" ? "active" : ""} onClick={() => setTab("profil")}>Profil</button>
          <button className={tab === "amis" ? "active" : ""} onClick={() => setTab("amis")}>Amis & groupes</button>
          <button className={tab === "securite" ? "active" : ""} onClick={() => setTab("securite")}>Sécurité</button>
          <button className={tab === "compte" ? "active" : ""} onClick={() => setTab("compte")}>Compte</button>
        </nav>

        <div className={`settings-section ${tab === "profil" ? "active" : ""}`}>
        <div className="card glass">
          <h2 style={{ marginTop: 0 }}>Compte</h2>
          <div style={{ display: "flex", gap: 16, alignItems: "center", marginBottom: 16, flexWrap: "wrap" }}>
            <div style={{ width: 76, height: 76, borderRadius: "50%", overflow: "hidden", background: "linear-gradient(135deg,#2563eb,#7c3aed)", display: "grid", placeItems: "center", fontSize: 28, fontWeight: 700 }}>
              {avatarPreview ? <img src={avatarPreview} alt="Avatar" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : (username || "U").slice(0, 1).toUpperCase()}
            </div>
            <div>
              <label className="btn btn-sm" style={{ cursor: "pointer", display: "inline-flex" }}>
                Changer la photo de profil
                <input type="file" accept="image/*" onChange={uploadAvatar} style={{ display: "none" }} />
              </label>
              <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>Depuis votre ordinateur ou votre galerie.</div>
            </div>
          </div>
          <form className="stack" onSubmit={saveProfile}>
            <div className="field-row">
              <div className="field"><label>Pseudo</label><input value={username} onChange={(e) => setUsername(e.target.value)} /><p className="muted" style={{ fontSize: 12, margin: "6px 0 0" }}>{usernameHint}</p></div>
              <div className="field"><label>Nom affiché</label><input value={displayName} onChange={(e) => setDisplayName(e.target.value)} /></div>
            </div>
            <div className="field"><label>Bio</label><textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} /></div>
            <div><button className="btn btn-primary" type="submit">Enregistrer le profil</button></div>
          </form>
        </div>

        </div>

        <div className={`settings-section ${tab === "securite" ? "active" : ""}`}>
        <div className="card glass">
          <h2 style={{ marginTop: 0 }}>Mot de passe</h2>
          <div className="field"><label>Ancien mot de passe</label><input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} autoComplete="current-password" /></div>
          <div className="field-row">
            <div className="field"><label>Nouveau mot de passe</label><input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" /></div>
            <div className="field"><label>Confirmer le nouveau mot de passe</label><input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" /></div>
          </div>
          <button className="btn" onClick={changePassword} type="button">Réinitialiser mon mot de passe</button>
        </div>

        <div className="card glass">
          <h2 style={{ marginTop: 0 }}>E-mail & confidentialité</h2>
          <p className="muted" style={{ marginTop: 0 }}>E-mail actuel : {email || "—"}</p>
          <div className="field"><label>Nouvelle adresse e-mail (vérification requise)</label><input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} /></div>
          <button className="btn" style={{ marginBottom: 16 }} onClick={() => api("/api/account/email", "PATCH", { email: newEmail })} type="button">Changer l’e-mail</button>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <label style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={showLikes} onChange={(e) => setShowLikes(e.target.checked)} /> Afficher le nombre de likes sur mes souvenirs</label>
            <label style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={commentsEnabled} onChange={(e) => setCommentsEnabled(e.target.checked)} /> Autoriser les commentaires</label>
            <label style={{ display: "flex", gap: 8, alignItems: "center" }}><input type="checkbox" checked={repliesEnabled} onChange={(e) => setRepliesEnabled(e.target.checked)} /> Autoriser les réponses aux commentaires</label>
          </div>
        </div>

        <div className="card glass">
          <h2 style={{ marginTop: 0 }}>Musique d'ambiance</h2>
          <MusicVolumeControl />
        </div>

        </div>

        <div className={`settings-section ${tab === "amis" ? "active" : ""}`}>
        </div>

        <div className={`settings-section ${tab === "amis" ? "active" : ""}`}>
        <div className="card glass">
          <h2 style={{ marginTop: 0 }}>Amis & groupes</h2>
          <form onSubmit={search} style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
            <input placeholder="Rechercher un pseudo..." value={friendQuery} onChange={(e) => setFriendQuery(e.target.value)} style={{ flex: 1, minWidth: 220 }} />
            <button className="btn" type="submit">Rechercher</button>
          </form>
          {searchResults.length > 0 && <div style={{ marginBottom: 14 }}>{searchResults.map((p) => (
            <div key={p.id} className="list-row"><div><strong>@{p.username}</strong></div><button className="btn btn-sm" onClick={() => sendRequest(p.id)}>Ajouter</button></div>
          ))}</div>}
          {pendingIn.length > 0 && <div style={{ marginBottom: 14 }}><div className="muted" style={{ fontSize: 13 }}>Demandes reçues</div>{pendingIn.map((f) => (
            <div key={f.id} className="list-row"><div>@{f.requester?.username}</div><div style={{ display: "flex", gap: 8 }}><button className="btn btn-sm btn-primary" onClick={() => respond(f.id, "accept")}>Accepter</button><button className="btn btn-sm" onClick={() => respond(f.id, "decline")}>Refuser</button></div></div>
          ))}</div>}
          <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>Mes amis</div>
          {accepted.length === 0 ? <p className="muted">Aucun ami.</p> : accepted.map((f) => {
            const other = f.requester_id === userId ? f.addressee : f.requester;
            return <div key={f.id} className="list-row"><div>@{other?.username}</div><button className="btn btn-sm btn-danger" onClick={() => removeFriendship(f.id)}>Retirer</button></div>;
          })}
          <hr style={{ border: 0, borderTop: "1px solid rgba(255,255,255,0.08)", margin: "16px 0" }} />
          <form onSubmit={createGroup} style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
            <input placeholder="Nom du groupe" value={newGroup} onChange={(e) => setNewGroup(e.target.value)} style={{ flex: 1, minWidth: 220 }} />
            <button className="btn btn-primary" type="submit">Créer un groupe</button>
          </form>
          {groups.map((g) => (
            <div key={g.id} style={{ padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginBottom: 8 }}>
                <strong>{g.name}</strong><button className="btn btn-sm btn-danger" onClick={() => deleteGroup(g.id)}>Supprimer</button>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
                {(g.members || []).map((m: any) => <span key={m.id} className="pill">@{m.username} <button className="btn-ghost" style={{ padding: 0 }} onClick={() => removeMember(g.id, m.id)}>×</button></span>)}
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <select value={memberPick[g.id] || ""} onChange={(e) => setMemberPick((p) => ({ ...p, [g.id]: e.target.value }))} style={{ minWidth: 220 }}>
                  <option value="">Ajouter un ami...</option>{friends.map((f: any) => <option key={f.id} value={f.id}>@{f.username}</option>)}
                </select>
                <button className="btn btn-sm" onClick={() => addMember(g.id)} type="button">Ajouter</button>
              </div>
            </div>
          ))}
        </div>

        </div>

        <div className={`settings-section ${tab === "compte" ? "active" : ""}`}>
        </div>

        <div className={`settings-section ${tab === "compte" ? "active" : ""}`}>
        <div className="card glass">
          <h2 style={{ marginTop: 0, color: "#fecaca" }}>Supprimer le compte</h2>
          <p className="muted">Action définitive. Vos souvenirs et données associées sont supprimés.</p>
          <div className="field"><label>Tapez SUPPRIMER pour confirmer</label><input value={deleteConfirm} onChange={(e) => setDeleteConfirm(e.target.value)} /></div>
          <button className="btn btn-danger" onClick={async () => { if (await api("/api/account/delete", "DELETE", { confirm: deleteConfirm })) { router.push("/login"); router.refresh(); } }}>Supprimer définitivement mon compte</button>
        </div>
        </div>
      </div>
    </main>
  );
}
