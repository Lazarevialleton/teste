import type { Metadata } from "next";
import "./globals.css";
import AuthSessionGuard from "@/components/AuthSessionGuard";
import BackgroundMusic from "@/components/BackgroundMusic";

export const metadata: Metadata = {
  title: "GPGraff",
  description: "Déposez et explorez vos souvenirs sur un globe terrestre interactif.",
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
