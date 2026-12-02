import { CopyEmail } from "./CopyEmail";
import { site } from "@/lib/content";

const links = [
  ["Book a call", site.links.booking],
  ["LinkedIn", site.links.linkedin],
  ["X", site.links.x],
  ["Dribbble", site.links.dribbble],
] as const;

/** A divider, a "Get in touch" heading, the email underlined below it in big type, and a few small links. No form. */
export function Contact({ level = "h2" }: { level?: "h1" | "h2" }) {
  const Title = level;
  // the footer adds its own 2rem above its divider, so the bottom padding here is smaller to keep both sides of the divider equal
  return (
    <section id="contact" aria-labelledby="contact-title" className="border-t border-line pt-8 pb-0 sm:pt-12 sm:pb-4">
      <div className="wrap">
        <Title id="contact-title" className="mb-4 text-[clamp(36px,8vw,64px)] leading-[0.95] font-medium tracking-tight text-fg/60 uppercase font-mono sm:mb-4">Get in touch</Title>
        <CopyEmail email={site.links.email} />
        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
          {links.map(([label, href]) => (
            <li key={label}>
              <a href={href} target="_blank" rel="noopener noreferrer" className="group inline-flex items-center gap-1 text-base text-muted hover:text-fg">
                {label}<span className="transition-transform group-hover:translate-x-0.5" aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
