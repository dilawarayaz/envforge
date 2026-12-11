import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "EnvForge — .env Validator, Secret Checker & Example Generator",
  description: "Paste a .env file and instantly validate it, mask secrets, spot public-prefixed secrets, compare two environments, and generate .env.example, JSON, Docker and GitHub Actions output. 100% client-side — nothing is uploaded or stored.",
  keywords: ["env validator", ".env checker", "env example generator", "dotenv tool"],
  openGraph: { title: "EnvForge — Validate your .env before it breaks production", description: "Secret masking, environment comparison and .env.example generation. Free and private.", type: "website" },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body className="bg-slate-100 text-slate-900 antialiased">{children}</body></html>;
}
