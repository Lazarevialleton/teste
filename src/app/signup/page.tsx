"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const clean = username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(clean)) {
      setError("Le pseudo doit contenir 3 à 24 caractères (lettres, chiffres, _)."); setLoading(false); return;
    }
    if (password.length < 8) {
      setError("Le mot de passe doit contenir au moins 8 caractères."); setLoading(false); return;
    }
    if (password !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas."); setLoading(false); return;
    }
    let supabase;
    try { supabase = createClient(); } catch { setError("Supabase non configuré (.env.local manquant)."); setLoading(false); return; }
    const origin = window.location.origin;
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${origin}/auth/callback?next=/login`,
        data: { username: clean, display_name: clean },
      },
    });
    setLoading(false);
    if (error) {
      setError(error.message.includes("already") ? "Ce pseudo ou cette adresse e-mail est déjà utilisé." : "Impossible de créer le compte.");
      return;
    }
    setDone(true);
  };

  const oauth = async (provider: "google" | "apple") => {
    setError(null);
    let supabase;
    try { supabase = createClient(); } catch { setError("Supabase non configuré (.env.local manquant)."); return; }
    const origin = window.location.origin;
    await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${origin}/auth/callback?next=/` },
    });
  };

  return (
    <main className="auth-page">
      <div className="starfield" />
      <div className="auth-card glass">
        <div className="brand" style={{ marginBottom: 18 }}><span className="brand-dot" /><span>Souvenirs du Monde</span></div>
        <h1>Créer un compte</h1>
        <p className="sub">E-mail, pseudo unique et mot de passe sécurisé.</p>
        {error && <div className="error" style={{ marginBottom: 12 }}>{error}</div>}
        {done ? (
          <div className="success">Inscription envoyée. Confirmez votre adresse e-mail via le lien reçu, puis connectez-vous avec votre pseudo.</div>
        ) : (
          <>
            <form className="stack" onSubmit={onSubmit}>
              <div>
                <label htmlFor="email">Adresse e-mail</label>
                <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="vous@exemple.com" />
              </div>
              <div>
                <label htmlFor="username">Pseudo unique</label>
                <input id="username" required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="ex: lazare_21" />
              </div>
              <div>
                <label htmlFor="password">Mot de passe sécurisé</label>
                <input id="password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="8 caractères minimum" />
              </div>
              <div>
                <label htmlFor="confirm">Confirmer le mot de passe</label>
                <input id="confirm" type="password" required minLength={8} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
              </div>
              <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? "Création..." : "Créer mon compte"}</button>
            </form>
            <div className="divider">ou</div>
            <div className="stack">
              <button className="btn" onClick={() => oauth("google")} type="button">Continuer avec Google</button>
              <button className="btn" onClick={() => oauth("apple")} type="button">Continuer avec Apple</button>
            </div>
          </>
        )}
        <p className="muted" style={{ marginTop: 18, fontSize: 14 }}>Déjà un compte ? <Link href="/login" style={{ color: "#7dd3fc" }}>Se connecter</Link></p>
      </div>
    </main>
  );
}
