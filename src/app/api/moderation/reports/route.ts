import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  const { data: mod } = await supabase.from("moderators").select("user_id").eq("user_id", user.id).maybeSingle();
  if (!mod) return NextResponse.json({ error: "Accès réservé aux modérateurs." }, { status: 403 });
  const { data } = await supabase
    .from("reports")
    .select("id,reporter_id,memory_id,comment_id,reason,status,moderation_action,created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  return NextResponse.json({ reports: data || [] });
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  const { data: mod } = await supabase.from("moderators").select("user_id").eq("user_id", user.id).maybeSingle();
  if (!mod) return NextResponse.json({ error: "Accès réservé aux modérateurs." }, { status: 403 });
  const body = await request.json().catch(() => ({}));
  const id = String(body.id || "");
  const action = String(body.action || "");
  if (!id || !["resolve", "dismiss", "remove"].includes(action)) return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  const status = action === "dismiss" ? "dismissed" : "resolved";
  const { error } = await supabase.from("reports").update({
    status,
    moderation_action: action,
    reviewed_by: user.id,
    reviewed_at: new Date().toISOString(),
  }).eq("id", id);
  if (error) return NextResponse.json({ error: "Mise à jour impossible." }, { status: 400 });
  if (action === "remove" && body.memory_id) {
    await supabase.from("memories").delete().eq("id", String(body.memory_id));
  }
  return NextResponse.json({ ok: true });
}
