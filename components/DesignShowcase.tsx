"use client";
import { GalleryBoard } from "./GalleryGrid";
import type { Design } from "@/lib/content";

/** The home page only shows the opening block of the Gallery; View More opens the rest. */
export function DesignShowcase({ designs }: { designs: Design[] }) {
  return <GalleryBoard designs={designs.slice(0, 6)} mobileCount={3} />;
}
