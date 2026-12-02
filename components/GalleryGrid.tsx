"use client";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { Shell } from "./Shell";
import type { Design } from "@/lib/content";

/**
 * A bento board on a six column grid with square cells, so a tile that is 4 by 3 cells is 4:3, 3 by 2 is 3:2,
 * 2 by 1 is a wide strip and 2 by 2 is a square. Each design sits in the shape closest to its own width and height.
 * A tile is [column, row, big, full width on phones]; rows restart at 1 inside each block.
 */
type Tile = [string, string, boolean, boolean];
const blocks: { rows: number; tiles: Tile[] }[] = [
  // one feature, a wide strip and four squares
  { rows: 5, tiles: [["1 / 5", "1 / 4", true, true], ["5 / 7", "1 / 3", false, false], ["5 / 7", "3 / 4", false, true], ["1 / 3", "4 / 6", false, false], ["3 / 5", "4 / 6", false, false], ["5 / 7", "4 / 6", false, false]] },
  // a square and a feature, a strip, then one wide band
  { rows: 5, tiles: [["1 / 3", "1 / 3", false, false], ["3 / 7", "1 / 4", true, true], ["1 / 3", "3 / 4", false, true], ["1 / 7", "4 / 6", false, true]] },
  // a feature with three wide screens stacked beside it, then two 3:2 tiles
  { rows: 5, tiles: [["1 / 5", "1 / 4", true, true], ["5 / 7", "1 / 2", false, true], ["5 / 7", "2 / 3", false, false], ["5 / 7", "3 / 4", false, false], ["1 / 4", "4 / 6", false, false], ["4 / 7", "4 / 6", false, false]] },
  // a wide tile and a square, then a big tile with a square and a strip beside it
  { rows: 5, tiles: [["1 / 5", "1 / 3", false, true], ["5 / 7", "1 / 3", false, false], ["1 / 5", "3 / 6", true, true], ["5 / 7", "3 / 5", false, false], ["5 / 7", "5 / 6", false, true]] },
  // one big opening tile across the whole width
  { rows: 4, tiles: [["1 / 7", "1 / 5", true, true]] },
  // the four Reworn illustrations as a big square, with a wide strip and a 3:2 tile stacked beside it
  { rows: 3, tiles: [["1 / 4", "1 / 4", false, true], ["4 / 7", "1 / 2", false, true], ["4 / 7", "2 / 4", false, true]] },
  // a tall portrait on the left, two 3:2 tiles stacked beside it
  { rows: 4, tiles: [["1 / 4", "1 / 5", false, false], ["4 / 7", "1 / 3", false, false], ["4 / 7", "3 / 5", false, true]] },
  // the Reworn onboarding screens across the whole width
  { rows: 3, tiles: [["1 / 7", "1 / 4", true, true]] },
];
// the blocks run in this order and start again after the last
const sequence = [0, 7, 5, 6, 1, 2, 3];

/** Walks the blocks in order and gives tile i its place. */
const place = (i: number) => {
  let left = i;
  let block = 0;
  let offset = 0;
  while (left >= blocks[sequence[block % sequence.length]].tiles.length) {
    const b = blocks[sequence[block % sequence.length]];
    left -= b.tiles.length;
    offset += b.rows;
    block++;
  }
  const [col, row, big, wide] = blocks[sequence[block % sequence.length]].tiles[left];
  const [r0, r1] = row.split(" / ").map(Number);
  const [c0, c1] = col.split(" / ").map(Number);
  return { col, row: `${r0 + offset} / ${r1 + offset}`, big, wide, width: Math.round(((c1 - c0) / 6) * 1200) };
};

/** The bento board on its own. The home page shows only the opening block of it. */
export function GalleryBoard({ designs, mobileCount }: { designs: Design[]; mobileCount?: number }) {
  return (
    <>
      <p className="sr-only" role="status">{designs.length} designs shown</p>
      {/* the board is its own container so the square cells can be sized from its width */}
      <div className="[container-type:inline-size]">
        <ul className="grid grid-cols-1 gap-2 md:grid-cols-6 md:[grid-auto-rows:calc((100cqw-2.5rem)/6)]">
          <AnimatePresence initial={false}>
            {designs.map((d, i) => {
              const p = place(i);
              return (
                <motion.li key={d.src} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
                  className={`min-h-0 md:[grid-column:var(--c)] md:[grid-row:var(--r)] ${mobileCount !== undefined && i >= mobileCount ? "max-md:hidden" : ""}`}
                  style={{ "--c": p.col, "--r": p.row } as React.CSSProperties}>
                  <div className="group relative block aspect-[var(--m)] size-full overflow-hidden bg-surface md:aspect-auto" style={{ backgroundColor: d.bg, "--m": d.phone ? `${d.phone.width} / ${d.phone.height}` : d.mobile ?? `${d.width} / ${d.height}` } as React.CSSProperties}>
                    <Image src={d.src} alt={d.title} fill quality={90} sizes={`(max-width: 768px) 100vw, ${p.width}px`} priority={i === 0} loading={i === 0 ? undefined : i < 4 ? "eager" : "lazy"}
                      className={`${d.phone ? "max-md:hidden " : ""}${d.fit === "cover" ? "object-cover" : "object-contain"} transition-transform duration-700 ease-out group-hover:scale-[1.05]`} />
                    {d.phone && (
                      <Image src={d.phone.src} alt="" aria-hidden="true" fill quality={90} sizes="100vw" loading="lazy" className="object-contain md:hidden" />
                    )}
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      </div>
    </>
  );
}

export function GalleryGrid({ designs }: { designs: Design[] }) {
  return (
    <Shell id="gallery" level="h1" title="Gallery" className="rise">
      <GalleryBoard designs={designs} />
    </Shell>
  );
}
