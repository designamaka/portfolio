import Image from "next/image";
import { DM_Sans, Plus_Jakarta_Sans } from "next/font/google";
import { picture } from "@/lib/content";
import { logoParts, logoRatio } from "@/lib/maketmasta-parts";

/**
 * Home page thumbnails: a product's colour, one idea and a little motion.
 * The moving parts are always smaller than the main thing. Resting states are the finished picture,
 * so reduced motion still looks right.
 */

// ChopBetter's landing page type, used small on its tile
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["500", "700"], display: "swap" });

// PostHub's landing page type
const dmSans = DM_Sans({ subsets: ["latin"], weight: ["500"], display: "swap" });

const root = "absolute inset-0 overflow-hidden [container-type:inline-size]";
const vars = (o: Record<string, string | number>) => o as React.CSSProperties;

const Mark = ({ src, alt, className = "", style }: { src: string; alt: string; className?: string; style?: React.CSSProperties }) => {
  const p = picture(src);
  return <Image src={p.src} alt={alt} width={p.width} height={p.height} sizes="(max-width: 768px) 50vw, 240px" quality={90} className={className} style={style} />;
};

/* ---------- PostHub: one glass pill, the text rolling from platform to platform like its landing page headline ---------- */

const platforms = ["Instagram", "Tiktok", "X", "Facebook", "LinkedIn"];
// the first name is repeated at the end so the loop has no jump
const reel = [...platforms, platforms[0]];

function PostHub() {
  return (
    <div className={`${root} ${dmSans.className}`}
      style={{ background: "radial-gradient(70% 55% at 85% 100%, rgba(168,85,247,0.45) 0%, rgba(168,85,247,0) 100%), linear-gradient(155deg, #6428d4 0%, #7c3aed 52%, #8a4cf2 100%)" }}>
      <div className="absolute inset-0 grid place-items-center">
        {/* a single pill: see-through fill, glossy border only; the text rolls up inside it */}
        <div className="relative w-[35cqw] rounded-full bg-white/10 transition-transform duration-500 ease-out group-hover:scale-105">
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-full p-[0.4cqw]"
            style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.9), rgba(255,255,255,0.16))", WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)", WebkitMaskComposite: "xor", mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)" }} />
          <div className="h-[10cqw] overflow-hidden rounded-full">
            <ul className="art-reel">
              {reel.map((name, i) => (
                <li key={i} className="flex h-[10cqw] items-center justify-center gap-[2cqw] text-[5.4cqw] leading-none font-medium tracking-[-0.02em] text-white">
                  <span className="size-[2.7cqw] shrink-0 rounded-full bg-white" />
                  {name}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      <span className="sr-only">PostHub</span>
    </div>
  );
}

/* ---------- Maketmasta: the cart rolls in, then the things on top drop onto it ---------- */

function Maketmasta() {
  return (
    <div className={`${root} bg-white`}>
      <div className="absolute inset-0 grid place-items-center">
        <div className="w-[22%] transition-transform duration-500 ease-out group-hover:scale-110">
          <div className="relative isolate bg-white" style={{ aspectRatio: logoRatio }}>
            {(Object.keys(logoParts) as (keyof typeof logoParts)[]).map((name) => {
              const part = logoParts[name];
              const p = picture(`assets/maketmasta/logo/${name}.png`);
              return (
                <Image key={name} src={p.src} alt="" width={p.width} height={p.height} sizes="160px" quality={90}
                  className={`art-mm-${name} absolute mix-blend-multiply`}
                  style={{ left: `${part.x}%`, top: `${part.y}%`, width: `${part.w}%`, height: `${part.h}%` }} />
              );
            })}
          </div>
        </div>
      </div>
      <span className="sr-only">Maketmasta</span>
    </div>
  );
}

/* ---------- Speedy: its four steps (Browse, Select, Confirm, Track) rolling in a flat white label, with a progress bar that fills as you go ---------- */

const steps = ["Browse", "Select", "Confirm", "Track"];
// the first step is repeated at the end so the loop has no jump
const stepReel = [...steps, steps[0]];

function Speedy() {
  return (
    <div className={`${root} ${jakarta.className}`} style={{ background: "radial-gradient(80% 60% at 50% 42%, #e8472a 0%, rgba(232,71,42,0) 100%), #d6381f" }}>
      <div className="absolute inset-0 grid place-items-center">
        <div className="w-[42cqw] transition-transform duration-500 ease-out group-hover:scale-105">
          {/* a flat white label with a small corner radius, not a pill */}
          <div className="h-[10.5cqw] overflow-hidden rounded-[1.25cqw] bg-white">
            <ul className="art-steps">
              {stepReel.map((name, i) => (
                <li key={i} className="flex h-[10.5cqw] items-center gap-[2.3cqw] px-[3.5cqw] text-[4.9cqw] leading-none font-bold tracking-[-0.02em] text-[#d6381f]">
                  <span className="w-[4.5cqw] text-[3cqw] font-semibold text-[#d6381f]/55">0{(i % steps.length) + 1}</span>
                  {name}
                </li>
              ))}
            </ul>
          </div>
          {/* four segments fill as the steps go by, like tracking an order */}
          <div className="mt-[2.6cqw] grid grid-cols-4 gap-[1.4cqw]" aria-hidden="true">
            {steps.map((s, j) => (
              <span key={s} className="block h-[1cqw] overflow-hidden rounded-[0.35cqw] bg-white/30">
                <span className={`art-seg art-seg-${j} block h-full origin-left bg-white`} />
              </span>
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">Speedy</span>
    </div>
  );
}

/* ---------- ChopBetter: a market list that changes every day of the week. Items get ticked and crossed out, then the next day's list takes over ---------- */

const week = [
  { day: "Monday", tape: "#ffd02b", items: ["egusi", "ogbono", "garri", "pounded yam"] },
  { day: "Tuesday", tape: "#a4c400", items: ["jollof rice", "plantain", "moi moi", "beans"] },
  { day: "Wednesday", tape: "#ff6a13", items: ["yam", "efo riro", "ofada rice", "dodo"] },
];
const itemColours = ["#0f6b3c", "#ff6a13", "#b98a00", "#6f9400"];
const paper = "bg-[#fbf6e9] [background-image:repeating-linear-gradient(transparent_0,transparent_6.2cqw,rgba(40,80,160,0.16)_6.2cqw,rgba(40,80,160,0.16)_6.5cqw)]";

function ChopBetter() {
  return (
    <div className={`${root} ${jakarta.className} bg-[#0a4a26]`}>
      <div className="absolute inset-0 grid place-items-center">
        <div className="transition-transform duration-500 ease-out group-hover:scale-105">
          <div className="relative mx-auto w-[38cqw]" style={{ aspectRatio: "9 / 9.6" }}>
            {week.map((d, n) => (
              <div key={d.day} className={`art-note art-note-${n} absolute inset-0 -rotate-2 rounded-[1cqw] px-[3.4cqw] pt-[3cqw] shadow-[0_1.8cqw_4.4cqw_rgba(0,25,10,0.4)] ${paper}`}>
                <span className="absolute -top-[1.3cqw] left-[4cqw] h-[3cqw] w-[11cqw] -rotate-3" style={{ background: d.tape, opacity: 0.9 }} />
                <p className="hand !text-[5cqw] !leading-[6.4cqw] !text-[#0f6b3c]">{d.day}</p>
                <ul className="mt-[0.4cqw]">
                  {d.items.map((item, i) => (
                    <li key={item} className="hand flex h-[6.5cqw] items-center gap-[2cqw] !text-[4.2cqw] !text-[#1b1700]">
                      <span className="grid size-[3cqw] shrink-0 place-items-center border border-[#1b1700]">
                        <span className={`art-box-${n}-${i} size-[1.8cqw]`} style={{ background: itemColours[i] }} />
                      </span>
                      <span className="relative">
                        {item}
                        <span className={`art-strike-${n}-${i} absolute inset-x-0 top-1/2 h-[0.3cqw] origin-left`} style={{ background: itemColours[i] }} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          {/* the week, with today lit up */}
          <div className="mt-[5.5cqw] flex justify-center gap-[1.8cqw]" aria-hidden="true">
            {["M", "T", "W", "T", "F", "S", "S"].map((letter, i) => (
              <span key={i} className={`${i < 3 ? `art-day-${i}` : ""} grid size-[3.6cqw] place-items-center rounded-full text-[1.9cqw] leading-none font-bold text-[#fbf6e9]`}
                style={{ background: i === 0 ? week[0].tape : "rgba(255,255,255,0.14)", color: i === 0 ? "#0a3a1d" : undefined }}>{letter}</span>
            ))}
          </div>
        </div>
      </div>
      <span className="sr-only">ChopBetter</span>
    </div>
  );
}

const art = { posthub: PostHub, maketmasta: Maketmasta, speedy: Speedy, chopbetter: ChopBetter } as const;
export type ArtSlug = keyof typeof art;

export function BrandArt({ slug }: { slug: ArtSlug }) {
  const Art = art[slug];
  return <Art />;
}
