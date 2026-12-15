import type { Metadata } from "next";
import "./globals.css";
import AuthSessionGuard from "@/components/AuthSessionGuard";

export const metadata: Metadata = {
  title: "Souvenirs du Monde",
  description: "Déposez et explorez vos souvenirs sur un globe terrestre interactif.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr">
      <body><AuthSessionGuard />{children}</body>
    </html>
  );
}
