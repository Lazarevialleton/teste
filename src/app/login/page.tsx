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
  const [remember, setRemember] = useState(true);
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
    if (remember) {
      localStorage.setItem("sdm_remember", "1");
    } else {
      localStorage.removeItem("sdm_remember");
      sessionStorage.setItem("sdm_session", "1");
    }
    router.push(next);
    router.refresh();
  };

  return (
    <main className="auth-page">
      <div className="starfield" />
      <div className="auth-card glass">
        <div className="brand" style={{ marginBottom: 18 }}>
          <span className="brand-dot" />
          <span>Souvenirs du Monde</span>
        </div>
        <h1>Bienvenue</h1>
        <p className="sub">Explorez la Terre et gardez vos souvenirs.</p>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 18 }}>
          <Link href="/signup" className="btn" style={{ textAlign: "center", padding: "14px 10px" }}>Créer un compte</Link>
          <div className="btn btn-primary" style={{ textAlign: "center", padding: "14px 10px", cursor: "default" }}>Se connecter</div>
        </div>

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
          <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14, color: "#cbd5e1" }}>
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            Rester connecté sur cet appareil
          </label>
          <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? "Connexion..." : "Se connecter"}</button>
        </form>
        <p className="muted" style={{ marginTop: 18, fontSize: 14 }}>
          <Link href="/reset-password" style={{ color: "#c4b5fd" }}>Mot de passe oublié ?</Link>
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
