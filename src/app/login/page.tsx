"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    params.get("error") ? "Échec de l'authentification. Réessayez." : null
  );

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    let supabase;
    try { supabase = createClient(); } catch { setError("Supabase non configuré (.env.local manquant)."); setLoading(false); return; }
    const clean = username.trim().toLowerCase();
    const { data: email, error: rpcError } = await supabase.rpc("email_for_username", { p_username: clean });
    if (rpcError || !email) {
      setError("Pseudo ou mot de passe incorrect.");
      setLoading(false);
      return;
    }
    const { error } = await supabase.auth.signInWithPassword({ email: String(email), password });
    setLoading(false);
    if (error) {
      setError("Pseudo ou mot de passe incorrect.");
      return;
    }
    router.push(next);
    router.refresh();
  };

  const oauth = async (provider: "google" | "apple") => {
    setError(null);
    let supabase;
    try { supabase = createClient(); } catch { setError("Supabase non configuré (.env.local manquant)."); return; }
    const origin = window.location.origin;
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) setError("Impossible de démarrer la connexion OAuth.");
  };

  return (
    <main className="auth-page">
      <div className="starfield" />
      <div className="auth-card glass">
        <div className="brand" style={{ marginBottom: 18 }}>
          <span className="brand-dot" />
          <span>Souvenirs du Monde</span>
        </div>
        <h1>Connexion</h1>
        <p className="sub">Connectez-vous avec votre pseudo et votre mot de passe.</p>
        {error && <div className="error" style={{ marginBottom: 12 }}>{error}</div>}
        <form className="stack" onSubmit={onSubmit}>
          <div>
            <label htmlFor="username">Pseudo</label>
            <input id="username" required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Votre pseudo" autoComplete="username" />
          </div>
          <div>
            <label htmlFor="password">Mot de passe</label>
            <input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Votre mot de passe" autoComplete="current-password" />
          </div>
          <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? "Connexion..." : "Se connecter"}</button>
        </form>
        <div className="divider">ou</div>
        <div className="stack">
          <button className="btn" onClick={() => oauth("google")} type="button">Continuer avec Google</button>
          <button className="btn" onClick={() => oauth("apple")} type="button">Continuer avec Apple</button>
        </div>
        <p className="muted" style={{ marginTop: 18, fontSize: 14 }}>
          <Link href="/reset-password" style={{ color: "#c4b5fd" }}>Mot de passe oublié ?</Link>
        </p>
        <p className="muted" style={{ marginTop: 8, fontSize: 14 }}>
          Pas encore de compte ? <Link href="/signup" style={{ color: "#7dd3fc" }}>Créer un compte</Link>
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="auth-page"><div className="starfield" /></main>}>
      <LoginForm />
    </Suspense>
  );
}
