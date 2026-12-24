import type { Metadata, Viewport } from "next";
import { Geist_Mono, Inter, Nanum_Pen_Script } from "next/font/google";
import { Providers } from "@/components/Providers";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { site } from "@/lib/content";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });
const hand = Nanum_Pen_Script({ weight: "400", subsets: ["latin"], variable: "--font-hand-face" });

export const metadata: Metadata = {
  metadataBase: new URL(site.meta.url),
  title: { default: site.meta.title, template: `%s | ${site.name}` },
  description: site.meta.description,
  openGraph: { type: "website", siteName: site.name, locale: "en_GB" },
  twitter: { card: "summary_large_image", creator: site.handles.x },
};

export const viewport: Viewport = { viewportFit: "cover", themeColor: "#0d0d0d" };

// runs before paint so the saved theme never flashes
const theme = `try{document.documentElement.dataset.theme=localStorage.getItem("theme")==="light"?"light":"dark"}catch(e){}`;

// the Christmas greeting on the home page, from 24 to 31 December 2026, once per visit (add ?christmas to see it any time)
const xmas = `try{var d=new Date(),h=document.documentElement;if(location.pathname==="/"&&(location.search.indexOf("christmas")>-1||(d.getFullYear()===2026&&d.getMonth()===11&&d.getDate()>=24&&!sessionStorage.getItem("amaka-xmas-seen")))){h.dataset.xmas="1";document.addEventListener("click",function(e){if(h.dataset.xmas&&e.target.closest&&e.target.closest(".fly-enter"))h.dataset.xmas="go"},true)}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" data-scroll-behavior="smooth" className={`${inter.variable} ${mono.variable} ${hand.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: theme + xmas }} /></head>
      <body className="font-sans text-base antialiased">
        <a href="#content" className="btn btn-solid fixed top-3 left-3 z-50 -translate-y-24 focus:translate-y-0">Skip to content</a>
        <Providers>
          <SiteHeader links={site.links} />
          <main id="content">{children}</main>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}
