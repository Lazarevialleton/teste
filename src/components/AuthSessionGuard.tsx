"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AuthSessionGuard() {
  useEffect(() => {
    let supabase;
    try { supabase = createClient(); } catch { return; }
    const run = async () => {
      const remember = localStorage.getItem("sdm_remember") === "1";
      const tabSession = sessionStorage.getItem("sdm_session") === "1";
      const { data } = await supabase.auth.getSession();
      if (!data.session) return;
      if (remember) return;
      if (tabSession) return;
      // Session persistante trouvée mais l'utilisateur n'a pas choisi "rester connecté"
      // (nouvelle ouverture de navigateur) -> déconnexion.
      await supabase.auth.signOut();
      window.location.href = "/login";
    };
    run();
  }, []);
  return null;
}
