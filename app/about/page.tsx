import type { Metadata } from "next";
import { Collage } from "@/components/Collage";
import { RichText, type Part } from "@/components/RichText";
import { Shell } from "@/components/Shell";
import { aboutNotes, aboutPieces } from "@/lib/collage";
import { about, home, section, site } from "@/lib/content";

export const metadata: Metadata = { title: "About", description: site.meta.description, alternates: { canonical: "/about" } };

const intro = section(about, "intro");
const templates = section(about, "templates");
const stack = section(home, "stack");

export default function About() {
  const [lead, ...rest] = intro.paragraphs;
  return (
    <>
      <section className="rise mx-auto max-w-[640px] px-5 pt-10 pb-12 sm:pt-16">
        <h1 className="text-[clamp(26px,4vw,34px)] leading-[1.2] font-medium tracking-tight text-balance text-fg">{lead.text}</h1>
        <div className="mt-6 space-y-4 text-[17px] leading-relaxed">
          {rest.map((paragraph: { text?: string; parts?: Part[] }, i: number) => (
            <p key={i}>{paragraph.text ?? <RichText parts={paragraph.parts!} />}</p>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          <a className="btn btn-solid" href={site.links.booking} target="_blank" rel="noopener noreferrer">Let&apos;s Talk</a>
          <a className="btn btn-soft" href={site.links.resume} target="_blank" rel="noopener noreferrer">Download Resume</a>
        </div>
      </section>

      <Collage pieces={aboutPieces} notes={aboutNotes} className="h-[600px] sm:h-auto sm:aspect-[25/10]" />

      <Shell id="templates" title="Templates created" intro="Free on Figma Community.">
        <ul className="border-t border-line">
          {templates.items.map((item: { title: string; description: string; href: string }) => (
            <li key={item.href} className="border-b border-line">
              <a href={item.href} target="_blank" rel="noopener noreferrer" className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto]">
                <span className="text-fg transition-transform group-hover:translate-x-2">{item.title}</span>
                <span className="text-sm text-muted max-sm:order-3">{item.description}</span>
                <span className="text-muted group-hover:text-fg" aria-hidden="true">↗</span>
              </a>
            </li>
          ))}
        </ul>
      </Shell>

      <Shell id="stack" title="Stack" intro={stack.subheading}>
        <ul className="flex flex-wrap gap-2">
          {stack.tools.map((tool: { name: string; href: string }) => (
            <li key={tool.name}><a className="btn btn-soft" href={tool.href} target="_blank" rel="noopener noreferrer">{tool.name}</a></li>
          ))}
        </ul>
      </Shell>
    </>
  );
}
