import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const { data, error } = await supabase
    .from("friend_groups")
    .select("id,name,created_at,friend_group_members(member:profiles!friend_group_members_member_id_fkey(id,username,display_name,avatar_url))")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const groups = (data || []).map((g: any) => ({
    id: g.id,
    name: g.name,
    created_at: g.created_at,
    members: (g.friend_group_members || []).map((m: any) => m.member).filter(Boolean),
  }));
  return NextResponse.json({ groups });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const name = String(body.name || "").trim();
  if (!name || name.length > 60) return NextResponse.json({ error: "Nom de groupe invalide." }, { status: 400 });

  const { data, error } = await supabase.from("friend_groups").insert({ owner_id: user.id, name }).select("id").single();
  if (error) return NextResponse.json({ error: "Création impossible." }, { status: 400 });
  return NextResponse.json({ id: data.id }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id manquant." }, { status: 400 });
  const { error } = await supabase.from("friend_groups").delete().eq("id", id).eq("owner_id", user.id);
  if (error) return NextResponse.json({ error: "Suppression refusée." }, { status: 403 });
  return NextResponse.json({ ok: true });
}
