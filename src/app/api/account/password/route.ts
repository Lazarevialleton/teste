import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const current = String(body.current_password || "");
  const next = String(body.new_password || "");
  if (next.length < 8) return NextResponse.json({ error: "8 caractères minimum." }, { status: 400 });
  const { data: email } = await supabase.rpc("email_for_username", { p_username: user.email?.split("@")[0] || "" });
  const ok = await supabase.auth.signInWithPassword({ email: String(email || user.email), password: current });
  if (ok.error) return NextResponse.json({ error: "Mot de passe actuel incorrect." }, { status: 400 });
  const { error } = await supabase.auth.updateUser({ password: next });
  if (error) return NextResponse.json({ error: "Mise à jour impossible." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
