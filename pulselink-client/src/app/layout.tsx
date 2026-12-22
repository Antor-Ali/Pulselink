import type { Metadata } from "next";
import { Playfair_Display, Source_Sans_3 } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/providers/AppProviders";
import { ChatbotWidget } from "@/components/ChatbotWidget";

const sourceSans = Source_Sans_3({
  variable: "--font-source-sans",
  subsets: ["latin"],
  display: "swap",
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "PulseLink | Blood Donation & Community Platform",
  description:
    "PulseLink connects blood donors, volunteers, and communities to make lifesaving donations faster and easier.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${sourceSans.variable} ${playfair.variable} h-full`}>
      <body className="min-h-full bg-background text-foreground antialiased">
        <AppProviders>{children}</AppProviders>
        <ChatbotWidget />
      </body>
    </html>
  );
}
