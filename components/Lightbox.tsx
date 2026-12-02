"use client";
import Image from "next/image";
import { motion } from "motion/react";
import { useEffect, useRef } from "react";

export type Shot = { src: string; width: number; height: number; title: string };

type Props = { shots: Shot[]; index: number | null; onIndex: (i: number | null) => void };

export function Lightbox({ shots, index, onIndex }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = index !== null;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const step = (by: number) => index !== null && onIndex((index + by + shots.length) % shots.length);
  const shot = index === null ? null : shots[index];
  const button = "cursor-pointer rounded-lg border border-white/20 px-3.5 py-2 text-sm hover:bg-white hover:text-black";

  return (
    <dialog ref={ref} className="lightbox" aria-label="Image viewer" onClose={() => onIndex(null)}
      onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}>
      {shot && (
        <div className="flex h-full flex-col gap-3 p-3 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <p className="min-w-0 text-sm text-white/50">{index! + 1} of {shots.length}</p>
            <button type="button" className={button} onClick={() => onIndex(null)}>Close</button>
          </div>
          <div className="relative min-h-0 flex-1" onClick={(e) => e.target === e.currentTarget && onIndex(null)}>
            <motion.div key={shot.src} className="absolute inset-0" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.22 }}
              drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.5}
              onDragEnd={(_, info) => { if (info.offset.x < -70) step(1); if (info.offset.x > 70) step(-1); }}>
              <Image src={shot.src} alt={shot.title} fill sizes="100vw" quality={90} className="object-contain" draggable={false} />
            </motion.div>
          </div>
          {shots.length > 1 && (
            <div className="flex justify-center gap-2">
              <button type="button" className={button} onClick={() => step(-1)}>Previous</button>
              <button type="button" className={button} onClick={() => step(1)}>Next</button>
            </div>
          )}
        </div>
      )}
    </dialog>
  );
}
