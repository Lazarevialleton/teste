import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

async function countCommentLikes(supabase: any, commentId: string) {
  const { count } = await supabase.from("comment_likes").select("*", { count: "exact", head: true }).eq("comment_id", commentId);
  return count || 0;
}

export async function POST(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const { error } = await supabase.from("comment_likes").insert({ comment_id: id, user_id: user.id });
  if (error && error.code !== "23505") return NextResponse.json({ error: "Action refusée." }, { status: 403 });
  return NextResponse.json({ liked: true, likes_count: await countCommentLikes(supabase, id) });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  await supabase.from("comment_likes").delete().eq("comment_id", id).eq("user_id", user.id);
  return NextResponse.json({ liked: false, likes_count: await countCommentLikes(supabase, id) });
}