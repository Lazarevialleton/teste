"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/";
  const [mode, setMode] = useState<"home" | "login">("home");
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
          <span className="brand-name">GPGraff</span>
        </div>
        <h1>GPGraff</h1>
        <p className="sub">Explorez la Terre, déposez vos souvenirs et partagez-les en toute sécurité.</p>

        {mode === "home" ? (
          <div className="stack" style={{ marginTop: 8 }}>
            <button className="btn btn-primary" style={{ padding: "14px 16px", fontSize: 16 }} onClick={() => { setMode("login"); setError(null); }}>
              Connexion
            </button>
            <Link href="/signup" className="btn" style={{ padding: "14px 16px", fontSize: 16, textAlign: "center" }}>
              Créer un compte
            </Link>
            <Link href="/reset-password" className="btn" style={{ padding: "14px 16px", fontSize: 16, textAlign: "center" }}>
              Mot de passe oublié ?
            </Link>
          </div>
        ) : (
          <>
            <div style={{ display: "flex", gap: 10, marginBottom: 18 }}>
              <button className="btn btn-ghost" onClick={() => { setMode("home"); setError(null); }}>← Retour</button>
            </div>
            <h2 style={{ margin: "0 0 14px", fontSize: 22 }}>Connexion</h2>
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
            <p className="muted" style={{ marginTop: 8, fontSize: 14 }}>
              Pas encore de compte ? <Link href="/signup" style={{ color: "#7dd3fc" }}>Créer un compte</Link>
            </p>
          </>
        )}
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
