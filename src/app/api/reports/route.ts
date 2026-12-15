import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const reason = String(body.reason || "").trim().slice(0, 1000);
  const memory_id = body.memory_id ? String(body.memory_id) : null;
  const comment_id = body.comment_id ? String(body.comment_id) : null;
  if (!reason) return NextResponse.json({ error: "Motif requis." }, { status: 400 });
  if ((!memory_id && !comment_id) || (memory_id && comment_id)) {
    return NextResponse.json({ error: "Cible invalide." }, { status: 400 });
  }

  const { error } = await supabase.from("reports").insert({
    reporter_id: user.id,
    memory_id,
    comment_id,
    reason,
  });
  if (error) return NextResponse.json({ error: "Signalement impossible." }, { status: 400 });
  return NextResponse.json({ ok: true }, { status: 201 });
}
