import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const groupId = String(body.group_id || "");
  const memberId = String(body.member_id || "");
  if (!groupId || !memberId) return NextResponse.json({ error: "Paramètres manquants." }, { status: 400 });

  const { data: group } = await supabase.from("friend_groups").select("id").eq("id", groupId).eq("owner_id", user.id).single();
  if (!group) return NextResponse.json({ error: "Groupe introuvable." }, { status: 404 });

  const { error } = await supabase.from("friend_group_members").insert({ group_id: groupId, member_id: memberId });
  if (error) return NextResponse.json({ error: "Ajout impossible (déjà membre ?)." }, { status: 400 });
  return NextResponse.json({ ok: true }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const groupId = searchParams.get("group_id");
  const memberId = searchParams.get("member_id");
  if (!groupId || !memberId) return NextResponse.json({ error: "Paramètres manquants." }, { status: 400 });

  const { data: group } = await supabase.from("friend_groups").select("id").eq("id", groupId).eq("owner_id", user.id).single();
  if (!group) return NextResponse.json({ error: "Groupe introuvable." }, { status: 404 });

  await supabase.from("friend_group_members").delete().eq("group_id", groupId).eq("member_id", memberId);
  return NextResponse.json({ ok: true });
}
