import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Inscrições em Oficinas",
  description: "Sistema de inscrições em oficinas acadêmicas — Grupo 05 Tucunaré."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
