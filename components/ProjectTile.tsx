"use client";
import Image from "next/image";
import Link from "next/link";
import { motion, useMotionValue, useSpring } from "motion/react";
import { useRef, useState } from "react";
import { lift } from "@/lib/look";

type Img = { src: string; width: number; height: number };
type Props = { href: string; title: string; role?: string; art?: React.ReactNode; cover: Img; reveal?: Img; video?: string; ratio: string; eager?: boolean };

export function ProjectTile({ href, title, role, art, cover, reveal, video, ratio, eager }: Props) {
  const player = useRef<HTMLVideoElement>(null);
  const [over, setOver] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 500, damping: 40 });
  const sy = useSpring(y, { stiffness: 500, damping: 40 });

  const enter = () => {
    setOver(true);
    if (player.current && !matchMedia("(prefers-reduced-motion: reduce)").matches) player.current.play().catch(() => {});
  };
  const leave = () => { setOver(false); player.current?.pause(); };

  return (
    <Link href={href} className="group block" onPointerEnter={(e) => e.pointerType !== "touch" && enter()} onPointerLeave={leave} onFocus={enter} onBlur={leave}
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); x.set(e.clientX - r.left); y.set(e.clientY - r.top); }}>
      <div className="relative">
        <div className={`relative overflow-hidden rounded-xl bg-surface ${ratio}`}>
          {art ?? (
            <Image src={cover.src} alt="" fill sizes="(max-width: 768px) 100vw, 520px" quality={90} loading={eager ? "eager" : "lazy"} className={`object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05] ${lift(cover.src)}`} />
          )}
          {reveal && <Image src={reveal.src} alt="" fill sizes="(max-width: 768px) 100vw, 520px" quality={90} className={`object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100 ${lift(reveal.src)}`} />}
          {video && <video ref={player} src={video} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} className={`pointer-events-none absolute inset-0 size-full bg-white object-contain transition-opacity duration-500 ${over ? "opacity-100" : "opacity-0"}`} />}
        </div>
        <motion.span aria-hidden="true" style={{ x: sx, y: sy }}
          className={`btn btn-solid pointer-events-none absolute top-3 left-3 hidden whitespace-nowrap shadow-lg transition-opacity [@media(pointer:fine)]:inline-flex ${over ? "opacity-100" : "opacity-0"}`}>
          Read the case study
        </motion.span>
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-4">
        <h3 className="text-sm font-medium text-fg">{title}</h3>
        {role && <p className="text-right text-sm text-muted">{role}</p>}
      </div>
    </Link>
  );
}
