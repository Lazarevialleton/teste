import type { Metadata, Viewport } from "next";
import "./globals.css";
import AuthSessionGuard from "@/components/AuthSessionGuard";
import BackgroundMusic from "@/components/BackgroundMusic";
import UiSoundEffects from "@/components/UiSoundEffects";
import { MusicProvider } from "@/lib/MusicContext";

export const metadata: Metadata = {
  title: "GPGraff",
  description: "GPGraff — pose ton art sur le globe.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#050814",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body>
        <AuthSessionGuard />
        <UiSoundEffects />
        <MusicProvider>
          {children}
          <BackgroundMusic />
        </MusicProvider>
      </body>
    </html>
  );
}