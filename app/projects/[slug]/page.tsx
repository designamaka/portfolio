import { evaluate } from "@mdx-js/mdx";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isValidElement, type ReactNode } from "react";
import * as runtime from "react/jsx-runtime";
import { Video, Zoomable } from "@/components/CaseMedia";
import { Toc } from "@/components/Toc";
import { caseStudies, picture } from "@/lib/content";
import { lift } from "@/lib/look";

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => caseStudies().map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const study = caseStudies().find((s) => s.slug === slug);
  if (!study) return {};
  return {
    title: study.title,
    description: study.summary,
    alternates: { canonical: `/projects/${slug}` },
    openGraph: { title: study.title, description: study.summary, url: `/projects/${slug}`, type: "article" },
  };
}

const text = (node: ReactNode): string =>
  typeof node === "string" ? node : Array.isArray(node) ? node.map(text).join("") : isValidElement<{ children?: ReactNode }>(node) ? text(node.props.children) : "";

const anchor = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

function Figure({ src = "", alt = "" }: { src?: string; alt?: string }) {
  const image = picture(src);
  return (
    <figure>
      <button type="button" data-zoom={image.src} data-w={image.width} data-h={image.height} data-title={alt} aria-label={`Enlarge: ${alt}`} className="block w-full cursor-zoom-in overflow-hidden rounded-xl border border-line">
        <Image src={image.src} alt={alt} width={image.width} height={image.height} sizes="(max-width: 1040px) 100vw, 1040px" quality={90} className={`block h-auto w-full ${lift(image.src)}`} />
      </button>
    </figure>
  );
}

const components = {
  // headings step up one level so the page outline reads correctly
  h3: ({ children }: { children?: ReactNode }) => <h2 id={anchor(text(children))}>{children}</h2>,
  h5: ({ children }: { children?: ReactNode }) => <h3>{children}</h3>,
  img: Figure,
  Video,
  a: ({ children, href }: { children?: ReactNode; href?: string }) => <a className="link" href={href}>{children}</a>,
  p: ({ children }: { children?: ReactNode }) => {
    if (isValidElement(children) && children.type === Figure) return children;
    if (/^(Note:|This is an early preview)/.test(text(children))) return <p className="note-callout">{children}</p>;
    return <p>{children}</p>;
  },
};

export default async function CaseStudyPage({ params }: Props) {
  const { slug } = await params;
  const studies = caseStudies();
  const study = studies.find((s) => s.slug === slug);
  if (!study) notFound();
  const next = studies.find((s) => s.slug === study.next)!;

  // the opening video or banner is shown full width, above the story
  const opening = study.body.match(/^\s*(<Video [^>]*\/>|!\[[^\]]*\]\([^)]*\))\s*/);
  const hero = opening ? (await evaluate(opening[1], { ...runtime })).default : null;
  const afterOpening = opening ? study.body.slice(opening[0].length) : study.body;
  // the status note sits under the summary, in its blue frame, with the wording as written
  const noted = afterOpening.match(/^\s*((?:Note: )?(?:This product is in active development|This is an early preview[^\n]*))\s*\n/);
  const status = noted ? noted[1] : null;
  const { default: Body } = await evaluate(noted ? afterOpening.slice(noted[0].length) : afterOpening, { ...runtime });
  const toc = [...study.body.matchAll(/^### (.+)$/gm)].map(([, t]) => ({ id: anchor(t), text: t }));
  const Hero = hero;
  const cover = picture(next.cover);

  return (
    <article>
      <header className="rise wrap pt-8 pb-8 sm:pt-10 sm:pb-10">
        <Link href="/#work" className="label hover:text-fg"><span aria-hidden="true">‹ </span>Selected Work</Link>
        <h1 className="mt-2 text-2xl leading-[1.15] font-semibold tracking-tight text-fg">{study.title}</h1>
        <p className="mt-3 text-[15px] leading-relaxed">{study.summary}</p>
        {status && <p className="note-callout mt-5 w-fit max-w-full">{status}</p>}
        <dl className="mt-6 flex gap-12 border-t border-line pt-4">
          <div><dt className="label">Role</dt><dd className="mt-1 text-sm text-fg">{study.role}</dd></div>
          <div><dt className="label">Year</dt><dd className="mt-1 text-sm text-fg">{study.date.slice(-4)}</dd></div>
        </dl>
        <div className="mt-6 flex flex-wrap gap-2">
          {study.links.map((link, i) => (
            <a key={link.href} className={`btn ${i ? "btn-soft" : "btn-solid"}`} href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>
          ))}
        </div>
      </header>
      <Zoomable>
        <Toc items={toc} />
        {Hero && (
          <div className="wrap pt-8 [&_figure]:m-0"><Hero components={components} /></div>
        )}
        <div className="mx-auto w-full max-w-[1000px] px-4 pt-4 pb-20">
          <div className="prose-case mx-auto w-full max-w-[620px] min-w-0">
            <Body components={components} />
          </div>
        </div>
      </Zoomable>
      <nav aria-label="Next project" className="border-t border-line">
        <div className="wrap">
          <Link href={`/projects/${next.slug}`} className="flex items-center justify-between gap-6 py-6 sm:py-8">
            {/* the words and the picture each react on their own */}
            <div className="group/text min-w-0 py-2 pr-6">
              <p className="label transition-colors group-hover/text:text-fg">Next project</p>
              <p className="mt-1.5 flex items-center gap-2 text-base font-medium text-fg">
                <span className="underline decoration-transparent decoration-1 underline-offset-4 transition-colors group-hover/text:decoration-fg">{next.title}</span>
                <span className="inline-block transition-transform duration-200 group-hover/text:translate-x-2" aria-hidden="true">→</span>
              </p>
            </div>
            <div className="group/img relative aspect-[4/3] w-[160px] shrink-0 overflow-hidden rounded-lg bg-surface ring-1 ring-transparent transition-shadow duration-200 hover:ring-fg/40 sm:w-[280px]">
              <Image src={cover.src} alt="" fill sizes="(max-width: 640px) 160px, 280px" quality={90} className={`object-cover transition-transform duration-500 group-hover/img:scale-110 ${lift(cover.src)}`} />
            </div>
          </Link>
        </div>
      </nav>
    </article>
  );
}
