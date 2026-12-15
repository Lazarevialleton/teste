import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim();
  const acceptedOnly = searchParams.get("accepted") === "1";

  if (q) {
    const { data, error } = await supabase.rpc("search_profiles", { q });
    if (error) return NextResponse.json({ error: "Recherche impossible." }, { status: 400 });
    return NextResponse.json({ profiles: data || [] });
  }

  const { data, error } = await supabase
    .from("friendships")
    .select("id,requester_id,addressee_id,status,created_at,requester:profiles!friendships_requester_id_fkey(id,username,display_name,avatar_url),addressee:profiles!friendships_addressee_id_fkey(id,username,display_name,avatar_url)")
    .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`)
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  const rows = (data || []).filter((r: any) => !acceptedOnly || r.status === "accepted");
  // format pratique pour la sélection de partage
  const friends = rows
    .filter((r: any) => r.status === "accepted")
    .map((r: any) => {
      const other = r.requester_id === user.id ? r.addressee : r.requester;
      return other;
    })
    .filter(Boolean);

  return NextResponse.json({ friendships: rows, friends, userId: user.id });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const addresseeId = String(body.addressee_id || "");
  if (!addresseeId) return NextResponse.json({ error: "Destinataire manquant." }, { status: 400 });
  if (addresseeId === user.id) return NextResponse.json({ error: "Action invalide." }, { status: 400 });

  const { error } = await supabase.from("friendships").insert({
    requester_id: user.id,
    addressee_id: addresseeId,
    status: "pending",
  });
  if (error) return NextResponse.json({ error: "Demande impossible (déjà envoyée ?)." }, { status: 400 });
  return NextResponse.json({ ok: true }, { status: 201 });
}
