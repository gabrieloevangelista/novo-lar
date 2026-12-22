import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { PlatformProvider } from "@/context/PlatformContext";
import { BrandPreloader } from "@/components/BrandPreloader";
import { LgpdConsentBanner } from "@/components/LgpdConsentBanner";
import { MobileTabBar } from "@/components/MobileTabBar";
import { TagManager } from "@/components/TagManager";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Novo Lar | A Jornada para o seu novo lar no campo",
  description:
    "A Jornada para o seu novo lar no campo: plataforma de viabilização da construção, da captação do recurso e definição do terreno até a conexão com os construtores.",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    shortcut: "/favicon.svg",
    apple: [{ url: "/icons/apple-touch-icon-v2.png", sizes: "180x180" }],
  },
  appleWebApp: {
    capable: true,
    title: "Novo Lar",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#182932",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="pt-BR"
      className={`${plusJakartaSans.variable} ${ibmPlexMono.variable}`}
    >
      <body className="min-h-[100dvh] bg-[var(--surface-canvas)] text-[var(--ink-primary)] antialiased">
        <BrandPreloader />
        <PlatformProvider>
          {children}
          <MobileTabBar />
          <LgpdConsentBanner />
          <TagManager />
        </PlatformProvider>
      </body>
    </html>
  );
}
