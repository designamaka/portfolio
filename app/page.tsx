import Link from "next/link";
import { Clients } from "@/components/Clients";
import { BrandArt, type ArtSlug } from "@/components/BrandArt";
import { Collage } from "@/components/Collage";
import { FlightGate } from "@/components/FlightGate";
import { Contact } from "@/components/Contact";
import { DesignShowcase } from "@/components/DesignShowcase";
import { PlaygroundCards } from "@/components/PlaygroundCards";
import { ProjectTile } from "@/components/ProjectTile";
import { RichText, type Part } from "@/components/RichText";
import { Shell } from "@/components/Shell";
import { homeNotes, homePieces } from "@/lib/collage";
import { caseStudies, designs, home, picture, section, site } from "@/lib/content";

const welcome = section(home, "welcome");

export default function Home() {
  const studies = Object.fromEntries(caseStudies().map((s) => [s.slug, s]));
  const all = designs();
  const tile = (slug: string, ratio: string, extra: { video?: string; reveal?: string; eager?: boolean } = {}) => {
    const s = studies[slug];
    return (
      <ProjectTile href={`/projects/${slug}`} title={s.title} role={s.role} art={<BrandArt slug={slug as ArtSlug} />} ratio={ratio}
        cover={picture(s.cover)} video={extra.video} reveal={extra.reveal ? picture(extra.reveal) : undefined} eager={extra.eager} />
    );
  };

  return (
    <>
      <FlightGate />
      {/* on larger screens the intro and the board fill the first screen exactly, under the 60px header */}
      <div className="sm:flex sm:h-[calc(100svh-60px)] sm:min-h-[600px] sm:flex-col">
        <section className="rise mx-auto max-w-[520px] px-4 pt-10 pb-8 sm:w-full sm:shrink-0 sm:pt-[clamp(24px,calc(18svh-96px),104px)] sm:pb-[clamp(24px,calc(14svh-66px),68px)]">
          <h1 className="sr-only">{site.name}, {site.role}</h1>
          <div className="space-y-3 text-[15px] leading-relaxed text-pretty">
            {welcome.paragraphs.map((parts: Part[], i: number) => <p key={i}><RichText parts={parts} /></p>)}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <a className="btn btn-solid text-[15px]" href={site.links.booking} target="_blank" rel="noopener noreferrer">Let&apos;s Talk</a>
            <a className="btn btn-soft text-[15px]" href={site.links.resume} target="_blank" rel="noopener noreferrer">Download Resume</a>
          </div>
        </section>

        <Collage pieces={homePieces} notes={homeNotes}
          frame="sm:flex sm:min-h-0 sm:flex-1 sm:items-center sm:justify-center sm:pb-2 sm:[container-type:size]"
          className="h-[145vw] sm:h-auto sm:aspect-[25/11] sm:w-[min(100cqw,calc(100cqh*25/11),1240px)] sm:max-w-none!" />
      </div>
      <Clients />

      <Shell id="work" title="Selected work" intro="Products I designed, from how people really get things done to the decisions behind the screens they use.">
        <div className="grid gap-x-3 gap-y-7 sm:grid-cols-2 sm:gap-x-4">
          <div className="space-y-7">
            {tile("posthub", "aspect-[5/6]", { video: "/video/posthub-demo.mp4", eager: true })}
            {tile("maketmasta", "aspect-[4/3]", { reveal: "assets/maketmasta/08-mobile-discovery.png" })}
          </div>
          <div className="space-y-7">
            {tile("chopbetter", "aspect-[3/2]", { video: "/video/chopbetter-demo.mp4" })}
            {tile("speedy", "aspect-[5/6]", { reveal: "assets/speedy/05-restaurant-flow.png" })}
          </div>
        </div>
      </Shell>

      <Shell id="playground" title="Playground" intro="Things I've shipped, designed and found helpful."
        aside={<Link href="/playground" className="link -my-2.5 inline-block py-2.5 text-sm">See the playground</Link>}>
        <PlaygroundCards limit={3} />
      </Shell>

      <Shell id="designs" title="Gallery" intro="Screens, components and illustrations I've made along the way."
        aside={<Link href="/gallery" className="link -my-2.5 inline-block py-2.5 text-sm">View More</Link>}>
        <DesignShowcase designs={all} />
      </Shell>

      <Contact />
    </>
  );
}
