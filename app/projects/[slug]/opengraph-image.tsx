import { caseStudies } from "@/lib/content";
import { ogCard, ogSize } from "@/lib/og";

export const alt = "Case study by Chiamaka Emmanuel";
export const size = ogSize;
export const contentType = "image/png";
export const generateStaticParams = () => caseStudies().map(({ slug }) => ({ slug }));

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const study = caseStudies().find((s) => s.slug === slug)!;
  return ogCard(study.title, study.summary);
}
