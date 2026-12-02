import { ShootingGame } from "./ShootingGame";
import { site } from "@/lib/content";

export function SiteFooter() {
  return (
    <footer className="mt-8 border-t border-line">
      <div className="wrap pt-6 pb-8 sm:pt-8 sm:pb-12">
        <ShootingGame />
      </div>
      <div className="wrap">
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-5">
          <p className="label">© 2026 {site.name}</p>
          <a href="#content" className="label hover:text-fg">Back to top</a>
        </div>
      </div>
    </footer>
  );
}
