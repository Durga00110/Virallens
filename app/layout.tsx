import type { Metadata } from "next";
// @ts-ignore -- Next.js loads this stylesheet at runtime; TypeScript may lack CSS declarations.
import "./globals.css";
export const metadata: Metadata = {
  title: "ViralLens — Chat with your documents",
  description: "Ask questions about your private documents and see the evidence.",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
