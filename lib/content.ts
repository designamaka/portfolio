import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import media from "./media.json";
import site from "@/content/site.json";
import home from "@/content/home.json";
import about from "@/content/about.json";
import playground from "@/content/playground.json";
import gallery from "@/content/gallery/gallery.json";

export { site, home, about, playground };

export type Picture = { src: string; width: number; height: number };

export function picture(key: string): Picture {
  const found = (media as Record<string, Picture>)[key.replace(/^(\.\.\/|\/)/, "")];
  if (!found) throw new Error(`No image called "${key}". Check the file name, then run "npm run media".`);
  return found;
}

export const section = <T = any>(page: { sections: any[] }, id: string): T =>
  page.sections.find((s) => s.id === id) as T;

export type CaseStudy = {
  slug: string;
  order: number;
  title: string;
  summary: string; role: string;
  date: string;
  cover: string;
  links: { label: string; href: string }[];
  next: string;
  body: string;
};

const dir = path.join(process.cwd(), "content/case-studies");

export function caseStudies(): CaseStudy[] {
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => {
      const { data, content } = matter(fs.readFileSync(path.join(dir, f), "utf8"));
      return { ...(data as Omit<CaseStudy, "body">), body: content };
    })
    .sort((a, b) => a.order - b.order);
}

export type Design = Picture & { title: string; tags: string[]; bg: string; fit: "contain" | "cover"; mobile?: string; phone?: Picture };

export const designs = (): Design[] =>
  (gallery as { file: string; title: string; tags: string[]; bg: string; fit?: "contain" | "cover"; mobile?: string; phoneFile?: string }[]).map((d) => ({
    ...picture(`gallery/${d.file}`),
    title: d.title,
    tags: d.tags,
    bg: d.bg,
    fit: d.fit ?? "contain",
    mobile: d.mobile,
    phone: d.phoneFile ? picture(`gallery/${d.phoneFile}`) : undefined,
  }));
