"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/** Phones only: a Menu button that opens a full screen list. */
export function MobileMenu({ items }: { items: { href: string; match: string; label: string }[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const path = usePathname();
  const close = () => dialog.current?.close();
  useEffect(close, [path]);

  return (
    <div className="sm:hidden">
      <button type="button" onClick={() => dialog.current?.showModal()} aria-haspopup="dialog" className="flex cursor-pointer items-center gap-2 py-1 font-mono text-sm font-semibold text-fg">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 8h16M4 16h16" /></svg>
        Menu
      </button>
      <dialog ref={dialog} aria-label="Menu" className="menu">
        <div className="flex h-full flex-col px-4 py-4">
          <button type="button" onClick={close} style={{ outline: "none" }} className="flex cursor-pointer items-center gap-2 self-start py-1 font-mono text-sm font-semibold text-fg focus-visible:underline focus-visible:underline-offset-4">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
            Close
          </button>
          <nav aria-label="Main" className="mt-10 flex flex-col">
            <Link href="/" onClick={close} aria-current={path === "/" ? "page" : undefined}
              className="border-b border-line py-4 font-mono text-base tracking-wide text-fg uppercase">
              Home
            </Link>
            {items.map((item) => (
              <Link key={item.label} href={item.href} onClick={close} aria-current={path.startsWith(item.match) ? "page" : undefined}
                className="border-b border-line py-4 font-mono text-base tracking-wide text-fg uppercase">
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </dialog>
    </div>
  );
}
