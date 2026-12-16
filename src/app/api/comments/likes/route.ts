import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const ids = searchParams.get("ids");
  if (!ids) return NextResponse.json({ error: "ids requis" }, { status: 400 });

  const commentIds = ids.split(",");
  const { data, error } = await supabase
    .from("comment_likes")
    .select("comment_id, user_id")
    .in("comment_id", commentIds);

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const likes: Record<string, { count: number; liked: boolean }> = {};
  for (const commentId of commentIds) {
    const commentLikes = (data || []).filter((l: any) => l.comment_id === commentId);
    likes[commentId] = {
      count: commentLikes.length,
      liked: commentLikes.some((l: any) => l.user_id === user.id),
    };
  }

  return NextResponse.json({ likes });
}