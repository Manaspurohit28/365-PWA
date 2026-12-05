import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { Navigation } from "@/components/nav/Navigation";
import { ServiceWorkerRegister } from "@/components/pwa/ServiceWorkerRegister";
import { ThemeInitializer } from "@/components/pwa/ThemeInitializer";

export const metadata: Metadata = {
  title: "365 — One Day at a Time",
  description: "A calm, mobile-first personal habit tracker and daily vocabulary builder.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "365",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col antialiased selection:bg-emerald-500/20">
        <AuthProvider>
          <ThemeInitializer />
          <ServiceWorkerRegister />
          <Navigation>{children}</Navigation>
        </AuthProvider>
      </body>
    </html>
  );
}
