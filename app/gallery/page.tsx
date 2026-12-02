import type { Metadata } from "next";
import { GalleryGrid } from "@/components/GalleryGrid";
import { designs } from "@/lib/content";

export const metadata: Metadata = { title: "Gallery", description: "UI design by Chiamaka Emmanuel: mobile apps, websites, dashboards, components and illustrations.", alternates: { canonical: "/gallery" } };

export default function Gallery() {
  return <GalleryGrid designs={designs()} />;
}
