"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Starfield from "@/components/Starfield";
import LogoTag from "@/components/LogoTag";
import FenceButton from "@/components/FenceButton";
import PliersCursor from "@/components/PliersCursor";
import { playFenceCut, playScribble } from "@/lib/sfx";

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
  const zoneRef = useRef<HTMLDivElement>(null);
  const [cursorMode, setCursorMode] = useState<"marker" | "pliers" | "">("");
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
  const [biting, setBiting] = useState(false);

  useEffect(() => {
    const down = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input,textarea")) { playScribble(); return; }
      if (t.closest("[data-fence-button],button,a")) { playFenceCut(); setBiting(true); setTimeout(() => setBiting(false), 280); }
    };
    window.addEventListener("pointerdown", down);
    return () => window.removeEventListener("pointerdown", down);
  }, []);

  const onPointerMove = (e: React.PointerEvent) => {
    const root = zoneRef.current;
    if (!root) return;
    const x = e.clientX, y = e.clientY;
    setCursorPos({ x, y });
    let bestInput = Infinity;
    let bestBtn = Infinity;
    root.querySelectorAll("input, textarea, [data-cursor='marker']").forEach((el) => {
      const r = (el as HTMLElement).getBoundingClientRect();
      bestInput = Math.min(bestInput, dist(x, y, r));
    });
    root.querySelectorAll("button, a, [data-cursor='pliers']").forEach((el) => {
      const r = (el as HTMLElement).getBoundingClientRect();
      bestBtn = Math.min(bestBtn, dist(x, y, r));
    });
    if (bestInput === Infinity && bestBtn === Infinity) { setCursorMode(""); return; }
    setCursorMode(bestInput <= bestBtn ? "marker" : "pliers");
  };

  const onSubmit = async () => {
    setLoading(true);
    setError(null);
    let supabase;
    try { supabase = createClient(); } catch { setError("Supabase non configuré (.env.local manquant)."); setLoading(false); return; }
    const clean = username.trim().toLowerCase();
    const { data: email, error: rpcError } = await supabase.rpc("email_for_username", { p_username: clean });
    if (rpcError || !email) { setError("Pseudo ou mot de passe incorrect."); setLoading(false); return; }
    const { error } = await supabase.auth.signInWithPassword({ email: String(email), password });
    setLoading(false);
    if (error) { setError("Pseudo ou mot de passe incorrect."); return; }
    if (remember) { localStorage.setItem("sdm_remember", "1"); }
    else { localStorage.removeItem("sdm_remember"); sessionStorage.setItem("sdm_session", "1"); }
    router.push(next);
    router.refresh();
  };

  return (
    <main className="auth-page">
      <Starfield />
      {cursorMode === "pliers" && <PliersCursor x={cursorPos.x} y={cursorPos.y} biting={biting} />}
      <div
        ref={zoneRef}
        onPointerMove={onPointerMove}
        className={`auth-card glass login-zone ${cursorMode === "marker" ? "cursor-marker" : cursorMode === "pliers" ? "cursor-pliers" : ""}`}
      >
        <div style={{ marginBottom: 10 }}><LogoTag hero /></div>
        <p className="sub">Explorez la Terre, déposez vos souvenirs et partagez-les en toute sécurité.</p>

        {mode === "home" ? (
          <div className="stack" style={{ marginTop: 8 }}>
            <FenceButton className="btn-primary" style={{ padding: "14px 16px", fontSize: 16, width: "100%" }} onAction={() => { setMode("login"); setError(null); }}>
              Connexion
            </FenceButton>
            <FenceButton style={{ padding: "14px 16px", fontSize: 16, width: "100%" }} href="/signup">
              Créer un compte
            </FenceButton>
            <FenceButton style={{ padding: "14px 16px", fontSize: 16, width: "100%" }} href="/reset-password">
              Mot de passe oublié ?
            </FenceButton>
          </div>
        ) : (
          <>
            <div style={{ display: "flex", gap: 10, marginBottom: 18 }}>
              <button className="btn btn-ghost" onClick={() => { setMode("home"); setError(null); }}>← Retour</button>
            </div>
            <h2 style={{ margin: "0 0 14px", fontSize: 22, fontFamily: "'Permanent Marker', cursive", color: "#e9efff" }}>Connexion</h2>
            {error && <div className="error" style={{ marginBottom: 12 }}>{error}</div>}
            <form className="stack" onSubmit={(e) => e.preventDefault()}>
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
              <FenceButton className="btn-primary" style={{ padding: "12px 16px", fontSize: 16, width: "100%" }} disabled={loading} onAction={onSubmit}>
                {loading ? "Connexion..." : "Se connecter"}
              </FenceButton>
            </form>
            <p className="muted" style={{ marginTop: 18, fontSize: 14 }}>
              <a href="/reset-password" style={{ color: "#c4b5fd" }} onClick={(e) => { e.preventDefault(); router.push("/reset-password"); }}>Mot de passe oublié ?</a>
            </p>
            <p className="muted" style={{ marginTop: 8, fontSize: 14 }}>
              Pas encore de compte ? <a href="/signup" style={{ color: "#7dd3fc" }} onClick={(e) => { e.preventDefault(); router.push("/signup"); }}>Créer un compte</a>
            </p>
          </>
        )}
      </div>
    </main>
  );
}

function dist(x: number, y: number, r: DOMRect) {
  const dx = Math.max(r.left - x, 0, x - r.right);
  const dy = Math.max(r.top - y, 0, y - r.bottom);
  return Math.hypot(dx, dy);
}

export default function LoginPage() {
  return (
    <Suspense fallback={<main className="auth-page"><Starfield /></main>}>
      <LoginForm />
    </Suspense>
  );
}
