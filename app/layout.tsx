import type { Metadata } from "next";
import { Fraunces, Source_Sans_3 } from "next/font/google";
import "./globals.css";

const display = Fraunces({
  subsets: ["latin", "latin-ext"],
  variable: "--font-fraunces",
});

const sans = Source_Sans_3({
  subsets: ["latin", "latin-ext"],
  variable: "--font-source",
});

export const metadata: Metadata = {
  title: {
    default: "AI detector & rephraser",
    template: "%s · AI detector & rephraser",
  },
  description: "Detectează text generat de AI și reformulează-l, cu istoric pe cont.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro">
      <body className={`${display.variable} ${sans.variable} min-h-screen antialiased`}>
        {children}
      </body>
    </html>
  );
}
