import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const mine = searchParams.get("mine") === "1";
  const liked = searchParams.get("liked") === "1";
  const scope = searchParams.get("scope") || (mine ? "mine" : "all");

  if (liked) {
    const { data, error } = await supabase
      .from("likes")
      .select("memory:memories(id,user_id,title,description,memory_date,latitude,longitude,visibility,created_at,author:profiles!memories_user_id_fkey(id,username,display_name,avatar_url),memory_photos(id,storage_path,position))")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    const memories = await attachThumbs(supabase, (data || []).map((r: any) => r.memory).filter(Boolean));
    return NextResponse.json({ memories });
  }

  let query = supabase
    .from("memories")
    .select("id,user_id,title,description,memory_date,latitude,longitude,visibility,created_at,author:profiles!memories_user_id_fkey(id,username,display_name,avatar_url),memory_photos(id,storage_path,position)")
    .order("created_at", { ascending: false })
    .limit(800);

  if (scope === "mine") {
    query = query.eq("user_id", user.id);
  } else if (scope === "friends") {
    const { data: fr } = await supabase
      .from("friendships")
      .select("requester_id,addressee_id")
      .eq("status", "accepted")
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);
    const ids = new Set<string>([user.id]);
    (fr || []).forEach((f: any) => { ids.add(f.requester_id); ids.add(f.addressee_id); });
    query = query.in("user_id", Array.from(ids));
  }
  // scope === "all" : RLS renvoie déjà tout ce qui est accessible (public + partagés + miens)

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  const memories = await attachThumbs(supabase, data || []);
  return NextResponse.json({ memories });
}

async function attachThumbs(supabase: any, memories: any[]) {
  return Promise.all(memories.map(async (m) => {
    const photos = (m.memory_photos || []).sort((a: any, b: any) => a.position - b.position);
    const first = photos[0];
    let thumb_url: string | null = null;
    if (first?.storage_path) {
      const { data } = await supabase.storage.from("memory-photos").createSignedUrl(first.storage_path, 3600);
      thumb_url = data?.signedUrl || null;
    }
    return { ...m, thumb_url, photo_count: photos.length, memory_photos: undefined };
  }));
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const form = await request.formData();
  const title = String(form.get("title") || "").trim();
  const description = String(form.get("description") || "").trim();
  const memory_date = String(form.get("memory_date") || "");
  const latitude = Number(form.get("latitude"));
  const longitude = Number(form.get("longitude"));
  const visibility = String(form.get("visibility") || "private") as "public" | "private";
  const shareUsers = safeJsonArray(form.get("share_users"));
  const shareGroups = safeJsonArray(form.get("share_groups"));
  const photos = form.getAll("photos").filter((p): p is File => p instanceof File && p.size > 0);

  if (!title || title.length > 120) return NextResponse.json({ error: "Titre invalide." }, { status: 400 });
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
    return NextResponse.json({ error: "Coordonnées invalides." }, { status: 400 });
  }
  if (!["public", "private"].includes(visibility)) return NextResponse.json({ error: "Visibilité invalide." }, { status: 400 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(memory_date)) return NextResponse.json({ error: "Date invalide." }, { status: 400 });
  if (photos.length > 12) return NextResponse.json({ error: "12 photos maximum." }, { status: 400 });
  for (const p of photos) {
    if (!p.type.startsWith("image/")) return NextResponse.json({ error: "Seules les images sont autorisées." }, { status: 400 });
    if (p.size > 10 * 1024 * 1024) return NextResponse.json({ error: "Chaque photo doit faire moins de 10 Mo." }, { status: 400 });
  }

  const { data: memory, error } = await supabase
    .from("memories")
    .insert({
      user_id: user.id,
      title,
      description: description || null,
      memory_date,
      latitude,
      longitude,
      visibility,
    })
    .select("id")
    .single();

  if (error || !memory) return NextResponse.json({ error: error?.message || "Erreur création." }, { status: 400 });

  if (visibility === "private") {
    const validUsers = shareUsers.filter((id) => typeof id === "string" && id !== user.id);
    if (validUsers.length > 0) {
      const rows = validUsers.map((uid) => ({ memory_id: memory.id, shared_with_user_id: uid }));
      await supabase.from("memory_shares").insert(rows);
    }
    const validGroups = shareGroups.filter((id) => typeof id === "string");
    if (validGroups.length > 0) {
      const rows = validGroups.map((gid) => ({ memory_id: memory.id, group_id: gid }));
      await supabase.from("memory_share_groups").insert(rows);
    }
  }

  for (let i = 0; i < photos.length; i++) {
    const file = photos[i];
    const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `${user.id}/${memory.id}/${Date.now()}_${i}.${ext}`;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const { error: upErr } = await supabase.storage.from("memory-photos").upload(path, bytes, {
      contentType: file.type || "image/jpeg",
      upsert: false,
    });
    if (!upErr) {
      await supabase.from("memory_photos").insert({ memory_id: memory.id, storage_path: path, position: i });
    }
  }

  // optional audio
  const audio = form.get("audio");
  if (audio instanceof File && audio.size > 0) {
    if (audio.size > 15 * 1024 * 1024) return NextResponse.json({ error: "Audio trop volumineux (max 15 Mo)." }, { status: 400 });
    const ext = (audio.name.split(".").pop() || "mp3").toLowerCase().replace(/[^a-z0-9]/g, "") || "mp3";
    const path = `${user.id}/${memory.id}/audio_${Date.now()}.${ext}`;
    const bytes = new Uint8Array(await audio.arrayBuffer());
    const { error: upErr } = await supabase.storage.from("memory-audio").upload(path, bytes, { contentType: audio.type || "audio/mpeg", upsert: false });
    if (!upErr) await supabase.from("memories").update({ audio_path: path }).eq("id", memory.id).eq("user_id", user.id);
  }

  return NextResponse.json({ id: memory.id }, { status: 201 });
}

function safeJsonArray(v: FormDataEntryValue | null): string[] {
  if (typeof v !== "string") return [];
  try {
    const parsed = JSON.parse(v);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
