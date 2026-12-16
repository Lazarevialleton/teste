import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const { data: memory, error } = await supabase
    .from("memories")
    .select("*, author:profiles!memories_user_id_fkey(id,username,display_name,avatar_url,show_likes_count,comments_enabled,comment_replies_enabled), memory_photos(id,storage_path,position,created_at)")
    .eq("id", id)
    .single();

  if (error || !memory) return NextResponse.json({ error: "Souvenir introuvable." }, { status: 404 });

  // likes count + liked by me (le nombre peut être masqué par l'auteur)
  const [{ count }, { data: mine }] = await Promise.all([
    supabase.from("likes").select("*", { count: "exact", head: true }).eq("memory_id", id),
    supabase.from("likes").select("memory_id").eq("memory_id", id).eq("user_id", user.id).maybeSingle(),
  ]);
  const showLikes = memory.show_likes_count !== false && memory.author?.show_likes_count !== false;

  // signed URLs for photos (bucket privé)
  const photos = memory.memory_photos || [];
  const withUrls = await Promise.all(
    photos
      .sort((a: any, b: any) => a.position - b.position)
      .map(async (p: any) => {
        const { data } = await supabase.storage.from("memory-photos").createSignedUrl(p.storage_path, 3600);
        return { ...p, url: data?.signedUrl || null };
      })
  );

  let audio_url: string | null = null;
  if (memory.audio_path) {
    const { data } = await supabase.storage.from("memory-audio").createSignedUrl(memory.audio_path, 3600);
    audio_url = data?.signedUrl || null;
  }

  return NextResponse.json({
    memory: {
      ...memory,
      memory_photos: withUrls,
      audio_url,
      likes_count: showLikes ? count || 0 : null,
      comments_enabled: memory.author?.comments_enabled !== false,
      comment_replies_enabled: memory.author?.comment_replies_enabled === true,
      liked_by_me: !!mine,
    },
  });
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const patch: Record<string, any> = {};
  if (typeof body.title === "string") patch.title = body.title.trim().slice(0, 120);
  if (typeof body.description === "string") patch.description = body.description.trim().slice(0, 5000) || null;
  if (typeof body.memory_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.memory_date)) patch.memory_date = body.memory_date;
  if (body.visibility === "public" || body.visibility === "private") patch.visibility = body.visibility;
  if (typeof body.show_likes_count === "boolean") patch.show_likes_count = body.show_likes_count;
  if (Object.keys(patch).length === 0 && !body.share_users && !body.share_groups) {
    return NextResponse.json({ error: "Aucune modification." }, { status: 400 });
  }

  const { error } = await supabase.from("memories").update(patch).eq("id", id).eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "Modification refusée." }, { status: 403 });

  if (patch.visibility === "public") {
    await supabase.from("memory_shares").delete().eq("memory_id", id);
    await supabase.from("memory_share_groups").delete().eq("memory_id", id);
  } else if (patch.visibility === "private" || !patch.visibility) {
    const { data: mem } = await supabase.from("memories").select("visibility").eq("id", id).single();
    if (mem?.visibility === "private") {
      if (Array.isArray(body.share_users)) {
        await supabase.from("memory_shares").delete().eq("memory_id", id);
        const validUsers = body.share_users.filter((uid: string) => typeof uid === "string" && uid !== user.id);
        if (validUsers.length > 0) {
          const rows = validUsers.map((uid: string) => ({ memory_id: id, shared_with_user_id: uid }));
          await supabase.from("memory_shares").insert(rows);
        }
      }
      if (Array.isArray(body.share_groups)) {
        await supabase.from("memory_share_groups").delete().eq("memory_id", id);
        const validGroups = body.share_groups.filter((gid: string) => typeof gid === "string");
        if (validGroups.length > 0) {
          const rows = validGroups.map((gid: string) => ({ memory_id: id, group_id: gid }));
          await supabase.from("memory_share_groups").insert(rows);
        }
      }
    }
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  // récupérer les photos pour nettoyer le storage
  const { data: photos } = await supabase.from("memory_photos").select("storage_path").eq("memory_id", id);
  // RLS garantit que seul l'auteur peut supprimer le souvenir; on filtre aussi explicitement
  const { error } = await supabase.from("memories").delete().eq("id", id).eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "Suppression refusée." }, { status: 403 });

  const paths = (photos || []).map((p: any) => p.storage_path).filter(Boolean);
  if (paths.length > 0) {
    await supabase.storage.from("memory-photos").remove(paths);
  }
  return NextResponse.json({ ok: true });
}
