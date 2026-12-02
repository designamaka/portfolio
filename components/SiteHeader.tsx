"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Clock } from "./Clock";
import { MobileMenu } from "./MobileMenu";
import { DribbbleIcon, LinkedInIcon, MoonIcon, SunIcon, XIcon } from "./icons";

const nav = [
  { href: "/#work", match: "/projects", label: "Work" },
  { href: "/playground", match: "/playground", label: "Playground" },
  { href: "/gallery", match: "/gallery", label: "Gallery" },
  { href: "/contact", match: "/contact", label: "Contact" },
];

function ThemeSwitch() {
  const [theme, setTheme] = useState("dark");
  useEffect(() => setTheme(document.documentElement.dataset.theme ?? "dark"), []);
  const set = (next: string) => {
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch {}
    setTheme(next);
  };
  return (
    <div role="group" aria-label="Colour theme" className="flex">
      {([["light", "Light mode", <SunIcon key="s" />], ["dark", "Dark mode", <MoonIcon key="m" />]] as const).map(([value, label, icon]) => (
        <button key={value} type="button" aria-label={label} title={label} aria-pressed={theme === value} onClick={() => set(value)}
          className={`grid size-7 cursor-pointer place-items-center transition-colors ${theme === value ? "text-fg" : "text-muted/60 hover:text-fg"}`}>
          {icon}
        </button>
      ))}
    </div>
  );
}

export function SiteHeader({ links }: { links: { x: string; linkedin: string; dribbble: string } }) {
  const path = usePathname();
  const socials = [
    { label: "X", href: links.x, icon: <XIcon /> },
    { label: "LinkedIn", href: links.linkedin, icon: <LinkedInIcon /> },
    { label: "Dribbble", href: links.dribbble, icon: <DribbbleIcon /> },
  ];
  return (
    <header className="sticky top-0 z-30 bg-bg/85 backdrop-blur-md">
      <div className="wrap flex items-center justify-between gap-4 py-4">
        {/* phones get a Menu without Contact; wider screens show every link */}
        <MobileMenu items={nav.filter((item) => item.label !== "Contact")} />
        <div className="hidden sm:flex sm:items-center sm:gap-6">
          <Link href="/" className="font-mono text-sm font-semibold text-fg" aria-label="Amaka, home">Amaka</Link>
          <nav aria-label="Main" className="flex gap-4">
            {nav.map((item) => {
              const active = path.startsWith(item.match);
              return (
                <Link key={item.label} href={item.href} aria-current={active ? "page" : undefined}
                  className={`label -my-1 py-2 ${active ? "!text-fg underline underline-offset-8" : "hover:text-fg"}`}>
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden min-[1060px]:block"><Clock /></span>
          <div className="flex items-center">
            {socials.map((s) => (
              <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="grid size-7 place-items-center text-muted hover:text-fg">{s.icon}</a>
            ))}
          </div>
          <span className="h-4 w-px bg-line" aria-hidden="true" />
          <ThemeSwitch />
        </div>
      </div>
    </header>
  );
}
