import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ error: "E-mail invalide." }, { status: 400 });
  const origin = new URL(request.url).origin;
  const { error } = await supabase.auth.updateUser(
    { email },
    { emailRedirectTo: `${origin}/auth/callback?next=/settings` }
  );
  if (error) return NextResponse.json({ error: "Un e-mail de vérification n'a pas pu être envoyé." }, { status: 400 });
  await supabase.from("profiles").update({ email_pending: email }).eq("id", user.id);
  return NextResponse.json({ ok: true, message: "Un e-mail de vérification a été envoyé à la nouvelle adresse." });
}
