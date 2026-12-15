import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const id = String(body.id || "");
  const action = String(body.action || "");
  if (!id || !["accept", "decline"].includes(action)) return NextResponse.json({ error: "Requête invalide." }, { status: 400 });

  const status = action === "accept" ? "accepted" : "declined";
  // seul le destinataire peut accepter/refuser
  const { error } = await supabase
    .from("friendships")
    .update({ status })
    .eq("id", id)
    .eq("addressee_id", user.id);
  if (error) return NextResponse.json({ error: "Action refusée." }, { status: 403 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id manquant." }, { status: 400 });

  // RLS autorise les 2 parties; on filtre quand même
  const { error } = await supabase.from("friendships").delete().eq("id", id).or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);
  if (error) return NextResponse.json({ error: "Suppression refusée." }, { status: 403 });
  return NextResponse.json({ ok: true });
}
