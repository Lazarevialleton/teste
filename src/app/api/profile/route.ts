import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const username = new URL(request.url).searchParams.get("username");
  let targetId = user.id;
  if (username) {
    const { data: found } = await supabase.from("profiles").select("id").eq("username", username.toLowerCase()).maybeSingle();
    if (!found) return NextResponse.json({ error: "Profil introuvable." }, { status: 404 });
    targetId = found.id;
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("id,username,display_name,avatar_url,bio,username_changed_at,created_at,show_likes_count,comments_enabled,comment_replies_enabled")
    .eq("id", targetId)
    .single();
  if (error) return NextResponse.json({ error: "Profil introuvable." }, { status: 404 });

  const { data: memories } = await supabase
    .from("memories")
    .select("id,user_id,title,description,memory_date,latitude,longitude,visibility,created_at,show_likes_count")
    .eq("user_id", targetId)
    .eq("visibility", "public")
    .order("created_at", { ascending: false });

  return NextResponse.json({ profile: data, email: targetId === user.id ? user.email : undefined, memories: memories || [] });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const patch: Record<string, any> = {};
  if (typeof body.username === "string") {
    const clean = body.username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,24}$/.test(clean)) return NextResponse.json({ error: "Pseudo invalide (3-24, lettres/chiffres/_)." }, { status: 400 });
    patch.username = clean;
  }
  if (typeof body.display_name === "string") patch.display_name = body.display_name.trim().slice(0, 60) || null;
  if (typeof body.bio === "string") patch.bio = body.bio.trim().slice(0, 280) || null;
  if (typeof body.avatar_url === "string") patch.avatar_url = body.avatar_url.slice(0, 1000) || null;
  if (typeof body.show_likes_count === "boolean") patch.show_likes_count = body.show_likes_count;
  if (typeof body.comments_enabled === "boolean") patch.comments_enabled = body.comments_enabled;
  if (typeof body.comment_replies_enabled === "boolean") patch.comment_replies_enabled = body.comment_replies_enabled;

  if (Object.keys(patch).length === 0) return NextResponse.json({ error: "Aucune modification." }, { status: 400 });

  const { error } = await supabase.from("profiles").update(patch).eq("id", user.id);
  if (error) {
    const msg = error.message.includes("20 jours")
      ? "Le pseudo ne peut être modifié qu'une fois tous les 20 jours."
      : error.message.includes("duplicate") || error.message.includes("unique") || error.message.includes("Pseudo déjà")
        ? "Ce pseudo est déjà pris."
        : "Mise à jour refusée.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
  return NextResponse.json({ ok: true });
}
