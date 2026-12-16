import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Komervia — Reservas online para negocios de servicios",
  description:
    "Agenda online en bloques de 15 minutos sin choques y confirmación automática por WhatsApp para negocios de servicios.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Komervia",
  },
  icons: {
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#18181B",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FAFAFA] text-[#09090B] selection:bg-zinc-900 selection:text-white">
        {children}
      </body>
    </html>
  );
}
