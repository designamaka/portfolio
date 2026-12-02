"use client";
import Image from "next/image";
import { motion, useDragControls, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { ChessPrint } from "./ChessPrint";

type Place = {
  id: string;
  /** desktop position and width, in % of the board */
  at: [x: number, y: number, w: number];
  /** phone position and width; leave out to hide on phones */
  small?: [x: number, y: number, w: number];
  rotate?: number;
  /** handwritten label that pops up on hover */
  tag?: string;
};
type Picture = { src: string; width: number; height: number; alt: string };

export type Piece = Place &
  (
    | ({ kind: "pin"; caption?: undefined } & Picture)
    | ({ kind: "print"; caption?: string } & Picture)
    | { kind: "chess" }
    | { kind: "record"; title: string; artist: string; href: string }
    | { kind: "sticky"; small_line: string; big_line: string; href: string }
    | { kind: "journal"; title: string; line: string; href: string }
    | { kind: "list"; title: string; items: [item: string, done: boolean][]; href: string }
  );
export type Note = { text: string; at: [number, number]; small?: [number, number]; rotate?: number };

const vars = (at: number[], small?: number[]) =>
  ({ "--x": `${at[0]}%`, "--y": `${at[1]}%`, "--w": `${at[2] ?? 0}%`, "--sx": `${small?.[0] ?? 0}%`, "--sy": `${small?.[1] ?? 0}%`, "--sw": `${small?.[2] ?? 0}%` }) as React.CSSProperties;

function Photo({ p, className }: { p: Picture; className: string }) {
  return <Image src={p.src} alt={p.alt} width={p.width} height={p.height} quality={90} sizes="(max-width: 640px) 65vw, 380px" loading="eager" draggable={false} className={`pointer-events-none block h-auto w-full select-none ${className}`} />;
}

function Content({ p, wasDragged }: { p: Piece; wasDragged: () => boolean }) {
  switch (p.kind) {
    case "chess":
      return <ChessPrint wasDragged={wasDragged} />;
    case "pin":
      // a full spin
      return <Photo p={p} className="rounded-full ring-4 ring-white shadow-[0_10px_24px_rgba(0,0,0,0.45)] transition-transform duration-700 group-hover:rotate-[360deg]" />;
    case "print":
      // the picture leans in and a shine passes over it
      return (
        <div className="bg-white p-[5%] pb-[3%] shadow-[0_18px_40px_rgba(0,0,0,0.42)] transition-shadow duration-300 group-hover:shadow-[0_34px_60px_rgba(0,0,0,0.6)]">
          <div className="relative overflow-hidden">
            <Photo p={p} className="transition-transform duration-700 group-hover:scale-110" />
            <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-white/35 opacity-0 blur-md transition-all duration-700 group-hover:left-[130%] group-hover:opacity-100" />
          </div>
          {p.caption ? <p className="hand pt-1 text-center !text-[#111]">{p.caption}</p> : <div className="h-3" />}
        </div>
      );
    case "list":
      // the rest of the shopping gets ticked off, one item at a time
      return (
        <div className="aspect-[4/5] bg-[#fbf6e9] bg-[repeating-linear-gradient(transparent_0_17%,rgba(40,80,160,0.18)_17%_17.8%)] px-[9%] pt-[8%] shadow-[0_16px_30px_rgba(0,0,0,0.38)]">
          <p className="hand !text-[clamp(13px,2.1cqw,28px)] !text-[#0f6b3c]">{p.title} ↗</p>
          <ul className="mt-[6%] space-y-[3%]">
            {p.items.map(([item, done], i) => {
              const wait = { transitionDelay: done ? "0ms" : `${(i - 1) * 260}ms` };
              return (
                <li key={item} className="hand flex items-center gap-[6%] !text-[clamp(12px,1.8cqw,24px)] !text-[#1b1700]">
                  <span className="grid size-[0.7em] shrink-0 place-items-center border border-[#1b1700]" aria-hidden="true">
                    <span style={wait} className={`size-[0.38em] bg-[#0f6b3c] transition-transform duration-200 ${done ? "" : "scale-0 group-focus-within:scale-100 group-hover:scale-100"}`} />
                  </span>
                  <span className="relative">
                    {item}
                    <span aria-hidden="true" style={wait} className={`absolute inset-x-0 top-1/2 h-px origin-left bg-[#0f6b3c] transition-transform duration-300 ${done ? "" : "scale-x-0 group-focus-within:scale-x-100 group-hover:scale-x-100"}`} />
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      );
    case "record":
      // the disc slides out, spins, and notes float off it
      return (
        <div className="relative aspect-[5/4]">
          <div className="absolute top-[5%] right-0 aspect-square h-[90%] rounded-full bg-[repeating-radial-gradient(circle,#161616_0_2px,#0a0a0a_2px_4px)] shadow-[0_10px_26px_rgba(0,0,0,0.5)] transition-transform duration-500 group-focus-within:translate-x-[24%] group-hover:translate-x-[24%] group-hover:animate-[spin_2.4s_linear_infinite]">
            <div className="absolute inset-[34%] grid place-items-center rounded-full bg-[#f2c14e]"><span className="size-[14%] rounded-full bg-[#0a0a0a]" /></div>
            <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_30deg,transparent_0_12%,rgba(255,255,255,0.16)_18%,transparent_26%_62%,rgba(255,255,255,0.12)_70%,transparent_78%)]" />
          </div>
          <div className="absolute inset-y-0 left-0 flex aspect-square flex-col justify-between rounded-sm bg-[linear-gradient(150deg,#ff7a2f,#d6361c)] p-[8%] text-white shadow-[6px_18px_36px_rgba(0,0,0,0.45)] transition-transform duration-300 group-hover:-rotate-3">
            <span className="text-[clamp(11px,2cqw,25px)] leading-tight font-semibold">{p.title}</span>
            <span className="text-[clamp(9px,1.2cqw,15px)] opacity-90">{p.artist}</span>
          </div>
          {["♪", "♫", "♪"].map((note, i) => (
            <span key={i} aria-hidden="true" style={{ left: `${62 + i * 14}%`, animationDelay: `${i * 0.35}s` }}
              className="hand pointer-events-none absolute -top-1 opacity-0 group-hover:animate-[float-note_1.3s_ease-out_infinite]">{note}</span>
          ))}
        </div>
      );
    case "sticky":
      // it wiggles and a corner peels up
      return (
        <div className="relative flex aspect-square flex-col justify-center bg-[linear-gradient(170deg,#ffe96b,#ffd53a)] p-[10%] shadow-[0_16px_30px_rgba(0,0,0,0.38)] group-hover:animate-[wiggle_0.6s_ease-in-out]">
          <span className="absolute -top-2 left-1/2 h-5 w-2/5 -translate-x-1/2 -rotate-2 bg-white/55" aria-hidden="true" />
          <span className="hand !text-[clamp(11px,2.1cqw,26px)] !text-[#1b1700]">{p.small_line}</span>
          <span className="hand !text-[clamp(17px,3.5cqw,44px)] !text-[#1b1700]">{p.big_line} ↗</span>
          <span aria-hidden="true" className="absolute right-0 bottom-0 size-0 bg-[linear-gradient(315deg,var(--bg)_50%,#e6b800_50%)] shadow-[-3px_-3px_8px_rgba(0,0,0,0.18)] transition-all duration-300 group-focus-within:size-[24%] group-hover:size-[24%]" />
        </div>
      );
    case "journal":
      // the cover swings open on the page inside
      return (
        <div className="relative aspect-[3/4] [perspective:700px]">
          <div className="absolute inset-0 flex items-center justify-center rounded-r-xl rounded-l-[4px] bg-[#fbf7ee] pl-[22%] shadow-[0_20px_36px_rgba(0,0,0,0.45)]">
            <p className="hand pr-[8%] text-right !text-[clamp(10px,1.6cqw,21px)] !leading-tight !text-[#22104f]">{p.line}</p>
          </div>
          <div className="absolute inset-0 origin-left rounded-r-xl rounded-l-[4px] bg-[linear-gradient(120deg,#8a63f0,#5a35c4)] transition-transform duration-500 group-focus-within:[transform:rotateY(-74deg)] group-hover:[transform:rotateY(-74deg)]">
            <span className="absolute inset-y-0 left-0 w-[8%] bg-black/25" aria-hidden="true" />
            <span className="absolute inset-y-0 right-[14%] w-[6%] bg-[#22104f]" aria-hidden="true" />
            <div className="absolute top-[14%] left-[13%] w-[66%] bg-[#fbf7ee] px-[6%] py-[8%] text-center">
              <p className="hand !text-[clamp(11px,2cqw,26px)] !leading-[0.95] text-balance !text-[#22104f]">{p.title}</p>
            </div>
          </div>
        </div>
      );
  }
}

const labels = (p: Piece) =>
  p.kind === "record" ? `Play ${p.title} by ${p.artist} on Spotify`
  : p.kind === "sticky" ? `${p.small_line} ${p.big_line}`
  : p.kind === "journal" ? `${p.title}, ${p.line}`
  : p.kind === "list" ? "ChopBetter, my meal planning product"
  : undefined;

type ItemProps = { p: Piece; z: number; delay: number; fine: boolean; board: React.RefObject<HTMLDivElement | null>; raise: () => void };

function Item({ p, z, delay, fine, board, raise }: ItemProps) {
  const dragged = useRef(false);
  const calm = useReducedMotion();
  // on a phone a piece is picked up by pressing and holding it, so scrolling past it still works
  const controls = useDragControls();
  const node = useRef<HTMLDivElement>(null);
  const hold = useRef<{ timer?: number; x: number; y: number; on: boolean }>({ x: 0, y: 0, on: false });
  const [lifted, setLifted] = useState(false);
  useEffect(() => {
    const el = node.current; if (!el) return;
    // once a piece is held, the finger moves the piece and the page stays still
    const stop = (e: TouchEvent) => { if (hold.current.on && e.cancelable) e.preventDefault(); };
    el.addEventListener("touchmove", stop, { passive: false });
    return () => el.removeEventListener("touchmove", stop);
  }, []);
  const clearHold = () => { window.clearTimeout(hold.current.timer); hold.current.on = false; setLifted(false); };
  const press = (e: React.PointerEvent<HTMLDivElement>) => {
    dragged.current = false; raise();
    if (fine || e.pointerType !== "touch") return;
    const h = hold.current; h.x = e.clientX; h.y = e.clientY;
    const start = e.nativeEvent;
    window.clearTimeout(h.timer);
    h.timer = window.setTimeout(() => { h.on = true; dragged.current = true; setLifted(true); navigator.vibrate?.(12); controls.start(start); }, 260);
  };
  const wiggle = (e: React.PointerEvent<HTMLDivElement>) => {
    // moving before the press is long enough means the person is scrolling
    const h = hold.current;
    if (!h.on && h.timer && Math.hypot(e.clientX - h.x, e.clientY - h.y) > 8) window.clearTimeout(h.timer);
    tilt(e);
  };
  // the piece tips toward the cursor, like you are holding it
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 260, damping: 18 });
  const sry = useSpring(ry, { stiffness: 260, damping: 18 });
  const level = () => { rx.set(0); ry.set(0); };
  const tilt = (e: React.PointerEvent<HTMLDivElement>) => {
    if (calm || e.pointerType !== "mouse" || e.buttons) return level();
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 22);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 22);
  };
  const body = <Content p={p} wasDragged={() => dragged.current} />;

  return (
    <motion.div ref={node} drag dragListener={fine} dragControls={controls} dragConstraints={board} dragElastic={0.16} dragTransition={{ power: 0.2, timeConstant: 240 }}
      onPointerDown={press} onPointerUp={clearHold} onPointerCancel={clearHold} onDragStart={() => { dragged.current = true; level(); }} onDragEnd={clearHold}
      onPointerEnter={(e) => e.pointerType === "mouse" && raise()} onFocus={raise} onPointerMove={wiggle} onPointerLeave={level}
      initial={{ y: 26, rotate: p.rotate ?? 0 }} animate={{ y: 0, rotate: p.rotate ?? 0, scale: lifted ? 1.1 : 1 }}
      transition={{ type: "spring", stiffness: 160, damping: 15, delay }}
      whileHover={{ scale: 1.1, rotate: 0, y: -8, transition: { type: "spring", stiffness: 320, damping: 17 } }}
      whileDrag={{ scale: 1.12, rotate: 0 }}
      style={{ ...vars(p.at, p.small), zIndex: z }}
      className={`piece group absolute top-[var(--sy)] left-[var(--sx)] w-[var(--sw)] sm:top-[var(--y)] sm:left-[var(--x)] sm:w-[var(--w)] ${p.small ? "" : "max-sm:hidden"} ${fine ? "cursor-grab active:cursor-grabbing" : ""}`}>
      <motion.div style={{ rotateX: srx, rotateY: sry, transformPerspective: 700 }}>
        {"href" in p ? (
          <a href={p.href} target="_blank" rel="noopener noreferrer" draggable={false} className="block [-webkit-touch-callout:none]" aria-label={labels(p)}
            onClick={(e) => { if (dragged.current) e.preventDefault(); }} onContextMenu={(e) => { if (!fine) e.preventDefault(); }}>
            {body}
          </a>
        ) : body}
      </motion.div>
      {p.tag && (
        <span aria-hidden="true" className="hand pointer-events-none absolute -bottom-3 left-1/2 z-10 -translate-x-1/2 translate-y-2 -rotate-3 rounded-sm bg-white px-2 py-1 whitespace-nowrap !text-[#111] opacity-0 shadow-lg transition-all duration-200 group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:translate-y-0 group-hover:opacity-100">
          {p.tag}
        </span>
      )}
    </motion.div>
  );
}

/** A board of things from my life that you can pick up and move. */
export function Collage({ pieces, notes = [], className = "", frame = "" }: { pieces: Piece[]; notes?: Note[]; className?: string; frame?: string }) {
  const board = useRef<HTMLDivElement>(null);
  const top = useRef(pieces.length);
  const [z, setZ] = useState(() => pieces.map((_, i) => i + 1));
  const [fine, setFine] = useState(false);
  useEffect(() => setFine(matchMedia("(pointer: fine)").matches), []);
  const raise = (i: number) => {
    if (z[i] === top.current) return;
    top.current += 1;
    setZ((all) => all.map((v, j) => (j === i ? top.current : v)));
  };

  return (
    <div className={`grid-paper isolate overflow-hidden ${frame}`}>
      <div ref={board} className={`board relative mx-auto w-full max-w-[1000px] [container-type:inline-size] ${className}`}>
        {pieces.map((p, i) => (
          <Item key={p.id} p={p} z={z[i]} delay={i * 0.04} fine={fine} board={board} raise={() => raise(i)} />
        ))}
        {notes.map((n) => (
          <p key={n.text} aria-hidden="true" style={{ ...vars(n.at, n.small), rotate: `${n.rotate ?? -4}deg`, zIndex: 999 }}
            className={`note hand pointer-events-none absolute top-[var(--sy)] left-[var(--sx)] whitespace-nowrap sm:top-[var(--y)] sm:left-[var(--x)] ${n.small ? "" : "max-sm:hidden"}`}>
            {n.text}
          </p>
        ))}
      </div>
    </div>
  );
}
