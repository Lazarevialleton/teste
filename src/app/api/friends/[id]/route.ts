import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const status = String(body.status || "");
  if (!["accepted", "rejected"].includes(status)) return NextResponse.json({ error: "Statut invalide." }, { status: 400 });

  const { error } = await supabase.from("friendships").update({ status }).eq("id", id).eq("addressee_id", user.id);
  if (error) return NextResponse.json({ error: "Action impossible." }, { status: 400 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const { error } = await supabase.from("friendships").delete().eq("id", id).or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);
  if (error) return NextResponse.json({ error: "Suppression impossible." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
