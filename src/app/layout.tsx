import type { Metadata, Viewport } from "next";
import { Courier_Prime, Jacquard_24, Jersey_15, Pixelify_Sans, Press_Start_2P, VT323 } from "next/font/google";
import { DEFAULT_THEME } from "@/themes/names";
import "./base.css";

// Only the fonts of the default version are preloaded.
const black = Jacquard_24({ weight: "400", subsets: ["latin"], variable: "--f-black", preload: false });
const jersey = Jersey_15({ weight: "400", subsets: ["latin"], variable: "--f-jersey" });
const pixelify = Pixelify_Sans({ subsets: ["latin"], variable: "--f-pixelify" });
const press = Press_Start_2P({ weight: "400", subsets: ["latin"], variable: "--f-press", preload: false });
const vt = VT323({ weight: "400", subsets: ["latin"], variable: "--f-vt", preload: false });
const courier = Courier_Prime({ weight: ["400", "700"], subsets: ["latin"], variable: "--f-courier", preload: false });

const base = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3177");
const description = "The daily UChicago trivia game where the obvious answer is the worst one. Seven prompts, 25 seconds each.";
const image = `/og/${DEFAULT_THEME}.png`;
export const metadata: Metadata = {
  metadataBase: new URL(base), title: "Maroonillion", description,
  openGraph: { title: "Maroonillion", description, type: "website", url: "/", images: [{ url: image, width: 1200, height: 630, alt: "Maroonillion title screen in pixel art" }] }, twitter: { card: "summary_large_image", images: [image] },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", interactiveWidget: "resizes-visual", themeColor: "#15163a" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={[black, jersey, pixelify, press, vt, courier].map((f) => f.variable).join(" ")}><body>{children}</body></html>;
}
