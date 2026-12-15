"use client";

import { useState } from "react";
import LogoTag from "@/components/LogoTag";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

import Starfield from "@/components/Starfield";

export default function ResetPasswordPage() {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    let supabase;
    try { supabase = createClient(); } catch { setError("Supabase non configuré (.env.local manquant)."); setLoading(false); return; }
    const { data: exists } = await supabase.rpc("request_password_reset", {
      p_email: email.trim(),
      p_username: username.trim(),
    });
    if (exists) {
      const origin = window.location.origin;
      await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${origin}/auth/callback?next=/update-password`,
      });
    }
    setLoading(false);
    setDone(true);
  };

  return (
    <main className="auth-page">
      <Starfield />
      <div className="auth-card glass">
        <div className="brand" style={{ marginBottom: 18 }}><span className="brand-dot" /><LogoTag /></div>
        <h1>Mot de passe oublié ?</h1>
        <p className="sub">Renseignez votre e-mail et votre pseudo pour recevoir un lien sécurisé.</p>
        {error && <div className="error" style={{ marginBottom: 12 }}>{error}</div>}
        {done ? (
          <div className="success">Si les informations correspondent à un compte, un lien de réinitialisation a été envoyé. Il est temporaire et à usage unique.</div>
        ) : (
          <form className="stack" onSubmit={onSubmit}>
            <div>
              <label htmlFor="email">Adresse e-mail</label>
              <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <label htmlFor="username">Pseudo</label>
              <input id="username" required value={username} onChange={(e) => setUsername(e.target.value)} />
            </div>
            <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? "Envoi..." : "Envoyer le lien de réinitialisation"}</button>
          </form>
        )}
        <p className="muted" style={{ marginTop: 18, fontSize: 14 }}><Link href="/login" style={{ color: "#7dd3fc" }}>Retour à la connexion</Link></p>
      </div>
    </main>
  );
}
