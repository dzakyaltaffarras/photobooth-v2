import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OTHER HALF LIVE | Vintage & Cute P2P Photobooth",
  description: "Live split-screen photobooth berdua secara real-time buat pasangan LDR & bestie.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased selection:bg-pastelPink selection:text-darkCocoa">
        {children}
      </body>
    </html>
  );
}
