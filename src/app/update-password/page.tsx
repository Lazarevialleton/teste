"use client";

import { useState } from "react";
import LogoTag from "@/components/LogoTag";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

import Starfield from "@/components/Starfield";

export default function UpdatePasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) { setError("8 caractères minimum."); return; }
    if (password !== confirm) { setError("Les mots de passe ne correspondent pas."); return; }
    setLoading(true);
    setError(null);
    let supabase;
    try { supabase = createClient(); } catch { setError("Supabase non configuré (.env.local manquant)."); setLoading(false); return; }
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) { setError("Impossible de mettre à jour le mot de passe. Le lien a peut-être expiré."); return; }
    router.push("/");
    router.refresh();
  };

  return (
    <main className="auth-page">
      <Starfield />
      <div className="auth-card glass">
        <div className="brand" style={{ marginBottom: 18 }}><span className="brand-dot" /><LogoTag /></div>
        <h1>Nouveau mot de passe</h1>
        <p className="sub">Choisissez un nouveau mot de passe sécurisé.</p>
        {error && <div className="error" style={{ marginBottom: 12 }}>{error}</div>}
        <form className="stack" onSubmit={onSubmit}>
          <div>
            <label htmlFor="password">Nouveau mot de passe</label>
            <input id="password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div>
            <label htmlFor="confirm">Confirmer</label>
            <input id="confirm" type="password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
          <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? "Mise à jour..." : "Mettre à jour le mot de passe"}</button>
        </form>
      </div>
    </main>
  );
}
