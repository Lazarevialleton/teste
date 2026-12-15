import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  const { data, error } = await supabase
    .from("comments")
    .select("id,memory_id,user_id,parent_id,body,created_at,updated_at,author:profiles!comments_user_id_fkey(id,username,display_name,avatar_url)")
    .eq("memory_id", id)
    .order("created_at", { ascending: true });
  if (error) return NextResponse.json({ error: "Accès refusé." }, { status: 403 });
  return NextResponse.json({ comments: data || [] });
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const text = String(body.body || "").trim();
  const parentId = body.parent_id ? String(body.parent_id) : null;

  const { data: owner } = await supabase
    .from("memories")
    .select("user_id")
    .eq("id", id)
    .single();
  if (!owner) return NextResponse.json({ error: "Souvenir introuvable." }, { status: 404 });
  const { data: authorPrefs } = await supabase
    .from("profiles")
    .select("comments_enabled,comment_replies_enabled")
    .eq("id", owner.user_id)
    .single();
  if (authorPrefs?.comments_enabled === false) return NextResponse.json({ error: "Les commentaires sont désactivés." }, { status: 403 });
  if (parentId && authorPrefs?.comment_replies_enabled !== true) return NextResponse.json({ error: "Les réponses sont désactivées." }, { status: 403 });
  if (!text || text.length > 2000) return NextResponse.json({ error: "Commentaire invalide." }, { status: 400 });

  const { error } = await supabase.from("comments").insert({ memory_id: id, user_id: user.id, parent_id: parentId, body: text });
  if (error) return NextResponse.json({ error: "Impossible d'ajouter le commentaire." }, { status: 403 });
  return NextResponse.json({ ok: true }, { status: 201 });
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const commentId = searchParams.get("commentId");
  const body = await request.json().catch(() => ({}));
  const text = String(body.body || "").trim();
  if (!commentId || !text || text.length > 2000) return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  const { error } = await supabase.from("comments").update({ body: text }).eq("id", commentId).eq("memory_id", id).eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "Modification refusée." }, { status: 403 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const commentId = searchParams.get("commentId");
  if (!commentId) return NextResponse.json({ error: "commentId manquant." }, { status: 400 });
  const { error } = await supabase.from("comments").delete().eq("id", commentId).eq("memory_id", id).eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "Suppression refusée." }, { status: 403 });
  return NextResponse.json({ ok: true });
}
