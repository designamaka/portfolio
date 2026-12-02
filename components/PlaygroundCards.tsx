import Image from "next/image";
import { picture, playground } from "@/lib/content";

type Item = { name: string; description: string; image: string | null; alt: string; live: string | null; linkLabel?: string };

/** Thumbnail, name, description and one link, nothing else. `limit` shows only the first few (the home page). */
export function PlaygroundCards({ limit }: { limit?: number }) {
  const items = (playground as Item[]).slice(0, limit);
  return (
    <ul className="grid gap-x-4 gap-y-10 sm:grid-cols-3">
      {items.map((item, i) => {
        const image = item.image ? picture(item.image) : null;
        return (
          <li key={item.name} className="group flex flex-col">
            {/* on touch screens the thumbnail opens the same link as "Live", which is much easier to hit; with a mouse only the Live link opens */}
            {(() => {
              const thumb = (
                <div className="relative aspect-[3/2] overflow-hidden rounded-lg bg-surface">
                  {image ? (
                    <Image src={image.src} alt={item.live ? "" : item.alt} fill quality={90} sizes="(max-width: 640px) 100vw, 640px" loading={!limit && i < 3 ? "eager" : undefined} className="object-cover transition-transform duration-700 group-hover:scale-[1.04]" />
                  ) : (
                    <div className="grid h-full place-items-center text-sm text-muted">Screenshot coming soon</div>
                  )}
                </div>
              );
              return item.live ? (
                <a href={item.live} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true" className="block [@media(pointer:fine)]:pointer-events-none">{thumb}</a>
              ) : thumb;
            })()}
            <h3 className="mt-3 text-sm font-medium text-fg">{item.name}</h3>
            <p className="mt-1 text-sm leading-relaxed">{item.description}</p>
            {item.live && (
              <p className="mt-2 text-sm">
                <a className="link" href={item.live} target="_blank" rel="noopener noreferrer">{item.linkLabel ?? "Live"}<span className="sr-only">, {item.name}</span></a>
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
