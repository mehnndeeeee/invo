import type { Metadata } from "next";
import {
  Inter,
  Plus_Jakarta_Sans,
  DM_Sans,
  Playfair_Display,
  Lora,
  Merriweather,
  Oswald,
  Montserrat,
  Space_Grotesk,
  JetBrains_Mono,
  Roboto_Slab,
  Caveat,
} from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dmsans" });
const playfair = Playfair_Display({ subsets: ["latin"], variable: "--font-playfair" });
const lora = Lora({ subsets: ["latin"], variable: "--font-lora" });
const merriweather = Merriweather({
  subsets: ["latin"],
  weight: ["300", "400", "700"],
  variable: "--font-merriweather",
});
const oswald = Oswald({ subsets: ["latin"], variable: "--font-oswald" });
const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });
const robotoSlab = Roboto_Slab({ subsets: ["latin"], variable: "--font-slab" });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat" });

export const metadata: Metadata = {
  title: "Invoice Studio Ultra — Canva + Excel Invoicing Engine",
  description: "Industrial-grade visual invoice designer and spreadsheet engine",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const fontVars = [
    inter.variable,
    jakarta.variable,
    dmSans.variable,
    playfair.variable,
    lora.variable,
    merriweather.variable,
    oswald.variable,
    montserrat.variable,
    spaceGrotesk.variable,
    jetbrains.variable,
    robotoSlab.variable,
    caveat.variable,
  ].join(" ");

  return (
    <html lang="en" className={fontVars}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
