import { redirect } from "next/navigation";
import LogoTag from "@/components/LogoTag";
import Starfield from "@/components/Starfield";
import { createClient } from "@/lib/supabase/server";
import GlobeApp from "@/components/GlobeApp";

export default async function Home() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    return (
      <main className="auth-page">
        <Starfield />
        <div className="auth-card glass">
          <div className="brand" style={{ marginBottom: 18 }}><span className="brand-dot" /><LogoTag /></div>
          <h1>Configuration requise</h1>
          <p className="sub">Supabase n&apos;est pas encore configuré.</p>
          <ol className="muted" style={{ lineHeight: 1.8, paddingLeft: 18 }}>
            <li>Copiez <code>.env.example</code> en <code>.env.local</code></li>
            <li>Renseignez <code>NEXT_PUBLIC_SUPABASE_URL</code> et <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code></li>
            <li>Appliquez les migrations SQL du dossier <code>supabase/migrations</code></li>
            <li>Redémarrez le serveur</li>
          </ol>
        </div>
      </main>
    );
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return <GlobeApp />;
}
