import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { Providers } from "@/components/shared/providers";

const geist = Geist({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Styla — Let Us Style You",
  description: "Transform your photos into stunning AI art. Pick a style, upload your photo, get results in seconds.",
  openGraph: {
    title: "Styla — Let Us Style You",
    description: "Transform your photos into stunning AI art.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${geist.className} antialiased bg-background text-foreground`}>
        <Providers>
          {children}
          <Toaster richColors position="top-right" />
        </Providers>
      </body>
    </html>
  );
}
