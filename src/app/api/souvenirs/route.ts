import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  // RLS filtre déjà les souvenirs accessibles. On récupère une liste légère pour les pins.
  const { searchParams } = new URL(request.url);
  const mine = searchParams.get("mine") === "1";
  const liked = searchParams.get("liked") === "1";

  if (liked) {
    const { data, error } = await supabase
      .from("likes")
      .select("memory:memories(id,user_id,title,description,memory_date,latitude,longitude,visibility,created_at,author:profiles!memories_user_id_fkey(id,username,display_name,avatar_url))")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    const memories = (data || []).map((r: any) => r.memory).filter(Boolean);
    return NextResponse.json({ memories });
  }

  let query = supabase
    .from("memories")
    .select("id,user_id,title,description,memory_date,latitude,longitude,visibility,created_at,author:profiles!memories_user_id_fkey(id,username,display_name,avatar_url)")
    .order("created_at", { ascending: false })
    .limit(500);

  if (mine) query = query.eq("user_id", user.id);

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ memories: data || [] });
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
  if (photos.length > 10) return NextResponse.json({ error: "10 photos maximum." }, { status: 400 });
  for (const p of photos) {
    if (!p.type.startsWith("image/")) return NextResponse.json({ error: "Seules les images sont autorisées." }, { status: 400 });
    if (p.size > 8 * 1024 * 1024) return NextResponse.json({ error: "Chaque photo doit faire moins de 8 Mo." }, { status: 400 });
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

  // partages (uniquement si privé)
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

  // upload photos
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
