import type { MetadataRoute } from "next";
import { caseStudies, site } from "@/lib/content";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ["", "/playground", "/gallery", "/contact", ...caseStudies().map((s) => `/projects/${s.slug}`)];
  return paths.map((path) => ({ url: `${site.meta.url}${path}` }));
}
