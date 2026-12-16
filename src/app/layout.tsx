import type { Metadata, Viewport } from "next";
import "./globals.css";
import AuthSessionGuard from "@/components/AuthSessionGuard";
import BackgroundMusic from "@/components/BackgroundMusic";

export const metadata: Metadata = {
  title: "GPGraff",
  description: "Déposez et explorez vos souvenirs sur un globe terrestre interactif.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#050814",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body><AuthSessionGuard /><BackgroundMusic />{children}</body>
    </html>
  );
}
