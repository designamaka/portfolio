"use client";
import { useEffect, useRef, useState } from "react";
import { Lightbox, type Shot } from "./Lightbox";

/** Any image marked data-zoom inside opens full screen. */
export function Zoomable({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shots, setShots] = useState<Shot[]>([]);
  const [index, setIndex] = useState<number | null>(null);
  return (
    <div ref={ref} onClick={(e) => {
      const hit = (e.target as HTMLElement).closest<HTMLElement>("[data-zoom]");
      if (!hit || !ref.current) return;
      const all = [...ref.current.querySelectorAll<HTMLElement>("[data-zoom]")];
      setShots(all.map((el) => ({ src: el.dataset.zoom!, width: Number(el.dataset.w), height: Number(el.dataset.h), title: el.dataset.title! })));
      setIndex(all.indexOf(hit));
    }}>
      {children}
      <Lightbox shots={shots} index={index} onIndex={setIndex} />
    </div>
  );
}

export function Video({ src, label }: { src: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const watch = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) video.play().catch(() => {});
      else video.pause();
    }, { threshold: 0.35 });
    watch.observe(video);
    return () => watch.disconnect();
  }, []);
  return (
    <figure>
      <video ref={ref} src={src} aria-label={label} muted loop playsInline controls preload="metadata" className="block w-full rounded-2xl border border-line bg-surface" />
    </figure>
  );
}
