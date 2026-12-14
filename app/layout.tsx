
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mise | Restaurant Management",
  description: "Restaurant recipe costing and inventory management system.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
