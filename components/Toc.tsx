"use client";
import { useEffect, useState } from "react";

/** A slim bar under the header that lists the sections and follows you down the page. */
export function Toc({ items }: { items: { id: string; text: string }[] }) {
  const [active, setActive] = useState("");
  useEffect(() => {
    const onScroll = () => {
      let current = "";
      for (const item of items) {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.35) current = item.id;
      }
      setActive(current);
    };
    onScroll();
    addEventListener("scroll", onScroll, { passive: true });
    return () => removeEventListener("scroll", onScroll);
  }, [items]);
  return (
    <nav aria-label="On this page" className="sticky top-[60px] z-20 border-y border-line bg-bg/85 backdrop-blur-md">
      <div className="wrap">
        <ul className="-mx-2 flex gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {items.map((item) => (
            <li key={item.id} className="shrink-0">
              <a href={`#${item.id}`} aria-current={active === item.id ? "location" : undefined}
                className={`block border-b-2 px-2 py-3 text-sm whitespace-nowrap transition-colors ${active === item.id ? "border-fg text-fg" : "border-transparent text-muted hover:text-fg"}`}>
                {item.text}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
